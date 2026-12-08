import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTextLocally,
  applySuggestion,
  computeTextMetrics,
  extractLocalStyleTraits,
  mergeAiSuggestions,
} from './analyzer';
import { DEFAULT_PERSONAL_STYLE } from '../data/presets';
import { detectLanguage } from './language';

test('detects grammar, spelling, repeated words, and article mismatches', () => {
  const text = 'We recieve the the update from a hour ago and i should of checked.';
  const suggestions = analyzeTextLocally(text, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });

  const originals = suggestions.map((s) => s.original);
  assert.ok(originals.includes('recieve'));
  assert.ok(originals.includes('the the'));
  assert.ok(originals.includes('a hour'));
  assert.ok(originals.includes('i'));
  assert.ok(originals.includes('should of'));

  const receiveFix = suggestions.find((s) => s.original === 'recieve');
  assert.equal(receiveFix?.replacements[0], 'receive');
  assert.equal(receiveFix?.category, 'grammar');

  const noFalsePositive = analyzeTextLocally('There is a clear plan.', {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });
  assert.equal(noFalsePositive.some((s) => s.original === 'i'), false);
});

test('produces style-specific word replacements and preserves capitalization', () => {
  const text = 'Utilize this tool to assist the team.';
  const execSuggestions = analyzeTextLocally(text, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });

  const utilize = execSuggestions.find((s) => s.original === 'Utilize');
  assert.ok(utilize);
  assert.equal(utilize.replacements[0], 'Use');
  assert.equal(utilize.category, 'style');

  const academicSuggestions = analyzeTextLocally('We should show a lot of good results.', {
    styleId: 'academic',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });
  const academicOriginals = academicSuggestions.map((s) => s.original);
  assert.ok(academicOriginals.includes('show'));
  assert.ok(academicOriginals.includes('a lot of'));
  assert.ok(academicOriginals.includes('good'));
});

test('applySuggestion splices replacement cleanly and removes filler spaces', () => {
  const text = 'We basically need to utilize this.';
  const suggestions = analyzeTextLocally(text, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });

  const filler = suggestions.find((s) => s.original === 'basically');
  assert.ok(filler);
  const afterFiller = applySuggestion(text, filler, '');
  assert.equal(afterFiller, 'We need to utilize this.');

  const reanalyzed = analyzeTextLocally(afterFiller, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });
  const utilize = reanalyzed.find((s) => s.original === 'utilize');
  assert.ok(utilize);
  const finalText = applySuggestion(afterFiller, utilize, utilize.replacements[0]);
  assert.equal(finalText, 'We need to use this.');
});

test('respects custom rules and ignored words', () => {
  const text = 'Let us leverage synergy today.';
  const withCustom = analyzeTextLocally(text, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
    customRules: [
      {
        id: 'r1',
        avoid: 'synergy',
        prefer: 'collaboration',
        reason: 'Avoid buzzwords',
        enabled: true,
      },
    ],
    ignoredWords: ['leverage'],
  });

  assert.equal(withCustom.some((s) => s.original === 'synergy'), true);
  assert.equal(withCustom.some((s) => s.original === 'leverage'), false);
});

test('merges AI suggestions without duplicating overlapping spans', () => {
  const text = 'We recieve reports and need better framing.';
  const local = analyzeTextLocally(text, {
    styleId: 'executive',
    personalStyle: DEFAULT_PERSONAL_STYLE,
  });
  const merged = mergeAiSuggestions(text, local, [
    {
      original: 'recieve',
      replacements: ['receive'],
      category: 'grammar',
      reason: 'Duplicate overlap should be skipped',
    },
    {
      original: 'better framing',
      replacements: ['clearer context'],
      category: 'style',
      reason: 'Sharper executive phrasing',
    },
  ]);

  assert.equal(merged.filter((s) => s.original === 'recieve').length, 1);
  const aiItem = merged.find((s) => s.original === 'better framing');
  assert.ok(aiItem);
  assert.equal(aiItem.source, 'ai');
  assert.equal(aiItem.replacements[0], 'clearer context');
});

test('computes text metrics and extracts personal style traits', () => {
  const sample = "We're shipping fast today. Let's keep notes brief. Can't wait to share!";
  const profile = extractLocalStyleTraits(sample);
  assert.equal(profile.formality, 'Casual');
  assert.ok(profile.contractionRate > 0);
  assert.ok(profile.preferredPairs.length >= 4);

  const metrics = computeTextMetrics(sample, []);
  assert.equal(metrics.words, 12);
  assert.equal(metrics.sentences, 3);
  assert.equal(metrics.styleAlignment, 100);
});

test('detects English and German but leaves ambiguous or mixed input undetermined', () => {
  assert.equal(detectLanguage('We should receive the update.'), 'en');
  assert.equal(detectLanguage('Wir haben das garnicht gesehen.'), 'de');
  assert.equal(detectLanguage('Hallo hello'), 'unknown');
  assert.equal(detectLanguage('123'), 'unknown');
});

test('applies German rules without English fixes and supports a manual language override', () => {
  const text = 'Das ist garnicht der Standart und wir warten zum jetzigen Zeitpunkt.';
  const options = { styleId: 'executive' as const, personalStyle: DEFAULT_PERSONAL_STYLE, languageMode: 'auto' as const };
  const suggestions = analyzeTextLocally(text, options);
  assert.equal(suggestions.find((s) => s.original === 'garnicht')?.replacements[0], 'gar nicht');
  assert.equal(suggestions.find((s) => s.original === 'Standart')?.replacements[0], 'Standard');
  assert.equal(suggestions.find((s) => s.original === 'zum jetzigen Zeitpunkt')?.replacements[0], 'jetzt');
  assert.equal(analyzeTextLocally('Standart', { ...options, languageMode: 'en' }).length, 0);
  assert.equal(analyzeTextLocally('warscheinlich', { ...options, languageMode: 'de' })[0]?.replacements[0], 'wahrscheinlich');
  assert.equal(analyzeTextLocally('Hallo hello', options).length, 0);
});

test('matches German custom replacements at Unicode word boundaries', () => {
  const suggestions = analyzeTextLocally('Wir sagen äußerst höflich.', {
    styleId: 'personal',
    personalStyle: DEFAULT_PERSONAL_STYLE,
    languageMode: 'auto',
    customRules: [{ id: 'de', avoid: 'äußerst', prefer: 'sehr', reason: '', enabled: true }],
  });
  assert.equal(suggestions.find((s) => s.original === 'äußerst')?.replacements[0], 'sehr');
});
