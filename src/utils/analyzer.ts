import { GENERAL_STYLES } from '../data/presets';
import { detectLanguage, resolveLanguage, type LanguageMode } from './language';
import type {
  CustomReplacementRule,
  PersonalStyleData,
  StyleId,
  StyleProfile,
  Suggestion,
  SuggestionCategory,
  TextMetrics,
  WordPreferencePair,
} from '../types/writing';

interface RulePattern {
  pattern: RegExp;
  replacements: string[];
  category: SuggestionCategory;
  reason: string;
}

const GRAMMAR_RULES: RulePattern[] = [
  {
    pattern: /\brecieve\b/gi,
    replacements: ['receive'],
    category: 'grammar',
    reason: 'Spelling correction: "i" before "e" except after "c".',
  },
  {
    pattern: /\brecieved\b/gi,
    replacements: ['received'],
    category: 'grammar',
    reason: 'Spelling correction: "received" uses "ei" after "c".',
  },
  {
    pattern: /\bseperate\b/gi,
    replacements: ['separate'],
    category: 'grammar',
    reason: 'Spelling correction: "separate" is spelled with "a" in the middle.',
  },
  {
    pattern: /\bdefinately\b/gi,
    replacements: ['definitely'],
    category: 'grammar',
    reason: 'Spelling correction: "definitely" stems from "finite".',
  },
  {
    pattern: /\boccured\b/gi,
    replacements: ['occurred'],
    category: 'grammar',
    reason: 'Spelling correction: double "r" in "occurred".',
  },
  {
    pattern: /\buntill\b/gi,
    replacements: ['until'],
    category: 'grammar',
    reason: 'Spelling correction: "until" has a single "l".',
  },
  {
    pattern: /\bteh\b/gi,
    replacements: ['the'],
    category: 'grammar',
    reason: 'Typo correction: "the".',
  },
  {
    pattern: /\balot\b/gi,
    replacements: ['a lot', 'many'],
    category: 'grammar',
    reason: '"A lot" is always written as two separate words.',
  },
  {
    pattern: /\b(should|could|would) of\b/gi,
    replacements: ['$1 have'],
    category: 'grammar',
    reason: 'Use "have" instead of "of" after modal verbs.',
  },
  {
    pattern: /\byour welcome\b/gi,
    replacements: ["you're welcome"],
    category: 'grammar',
    reason: 'Use the contraction "you\'re" (you are) rather than possessive "your".',
  },
  {
    pattern: /\btheir going\b/gi,
    replacements: ["they're going"],
    category: 'grammar',
    reason: 'Use "they\'re" (they are) before a verb.',
  },
  {
    pattern: /\btheir is\b/gi,
    replacements: ['there is'],
    category: 'grammar',
    reason: 'Use existential "there" rather than possessive "their".',
  },
  {
    pattern: /\bdont\b/gi,
    replacements: ["don't"],
    category: 'grammar',
    reason: 'Missing apostrophe in contraction "don\'t".',
  },
  {
    pattern: /\bcant\b/gi,
    replacements: ["can't"],
    category: 'grammar',
    reason: 'Missing apostrophe in contraction "can\'t".',
  },
  {
    pattern: /\bwont\b/gi,
    replacements: ["won't"],
    category: 'grammar',
    reason: 'Missing apostrophe in contraction "won\'t".',
  },
  {
    pattern: /\bdidnt\b/gi,
    replacements: ["didn't"],
    category: 'grammar',
    reason: 'Missing apostrophe in contraction "didn\'t".',
  },
  {
    pattern: /\bdoesnt\b/gi,
    replacements: ["doesn't"],
    category: 'grammar',
    reason: 'Missing apostrophe in contraction "doesn\'t".',
  },
  {
    pattern: /\ba (hour|honest|honor|heir|apple|orange|umbrella|idea|issue|update|email)\b/gi,
    replacements: ['an $1'],
    category: 'grammar',
    reason: 'Use "an" before words beginning with a vowel sound.',
  },
  {
    pattern: /\ban (user|university|unit|uniform|unique|one-time|European)\b/gi,
    replacements: ['a $1'],
    category: 'grammar',
    reason: 'Use "a" before words that start with a consonant "y" or "w" sound.',
  },
  {
    pattern: /\b([a-zA-Z]+)\s+\1\b/gi,
    replacements: ['$1'],
    category: 'grammar',
    reason: 'Repeated consecutive word detected.',
  },
  {
    pattern: /\bfeedback from ([a-z]+) quick\b/gi,
    replacements: ['feedback from $1 quickly'],
    category: 'grammar',
    reason: 'Use the adverb "quickly" to modify a verb phrase.',
  },
  {
    pattern: /\b(reply|respond|finish|ship|move|act) quick\b/gi,
    replacements: ['$1 quickly'],
    category: 'grammar',
    reason: 'Use the adverb "quickly" instead of adjective "quick".',
  },
];

const CLARITY_RULES: RulePattern[] = [
  {
    pattern: /\bin order to\b/gi,
    replacements: ['to'],
    category: 'clarity',
    reason: '"In order to" can usually be tightened to "to" with zero loss of meaning.',
  },
  {
    pattern: /\bat this point in time\b/gi,
    replacements: ['now', 'currently'],
    category: 'clarity',
    reason: 'Wordy prepositional phrase—replace with "now" or "currently".',
  },
  {
    pattern: /\bdue to the fact that\b/gi,
    replacements: ['because', 'since'],
    category: 'clarity',
    reason: 'Replace wordy connector with "because".',
  },
  {
    pattern: /\bhas the ability to\b/gi,
    replacements: ['can'],
    category: 'clarity',
    reason: 'Direct modal verb "can" is cleaner and stronger.',
  },
  {
    pattern: /\bmake a decision\b/gi,
    replacements: ['decide'],
    category: 'clarity',
    reason: 'Replace nominalization with the direct action verb "decide".',
  },
  {
    pattern: /\bfor the purpose of\b/gi,
    replacements: ['for', 'to'],
    category: 'clarity',
    reason: 'Tighten wordy phrase to "for" or "to".',
  },
  {
    pattern: /\ba large number of\b/gi,
    replacements: ['many', 'numerous'],
    category: 'clarity',
    reason: 'Concise quantifier improves readability.',
  },
  {
    pattern: /\bon a daily basis\b/gi,
    replacements: ['daily'],
    category: 'clarity',
    reason: 'Single-word adverb "daily" is sharper.',
  },
  {
    pattern: /\bbasically\b/gi,
    replacements: [''],
    category: 'clarity',
    reason: 'Filler qualifier "basically" adds clutter without precision.',
  },
  {
    pattern: /\bvery unique\b/gi,
    replacements: ['unique', 'distinctive'],
    category: 'clarity',
    reason: '"Unique" is absolute and does not need "very".',
  },
];

const GERMAN_RULES: RulePattern[] = [
  { pattern: /(?<!\p{L})garnicht(?!\p{L})/giu, replacements: ['gar nicht'], category: 'grammar', reason: '"Gar nicht" wird getrennt geschrieben.' },
  { pattern: /(?<!\p{L})warscheinlich(?!\p{L})/giu, replacements: ['wahrscheinlich'], category: 'grammar', reason: 'Das Wort wird mit "h" geschrieben.' },
  { pattern: /(?<!\p{L})standart(?!\p{L})/giu, replacements: ['Standard'], category: 'grammar', reason: 'Die richtige Schreibweise ist "Standard".' },
  { pattern: /(?<!\p{L})seperat(?!\p{L})/giu, replacements: ['separat'], category: 'grammar', reason: 'Die richtige Schreibweise ist "separat".' },
  { pattern: /(?<!\p{L})wiederspiegeln(?!\p{L})/giu, replacements: ['widerspiegeln'], category: 'grammar', reason: 'Hier steht "wider" ohne "e".' },
  { pattern: /(?<!\p{L})(\p{L}+)\s+\1(?!\p{L})/giu, replacements: ['$1'], category: 'grammar', reason: 'Wiederholtes Wort.' },
  { pattern: /(?<!\p{L})zum jetzigen Zeitpunkt(?!\p{L})/giu, replacements: ['jetzt'], category: 'clarity', reason: '"Jetzt" ist kürzer und klarer.' },
];

const GERMAN_STYLE_RULES: Partial<Record<StyleId, RulePattern[]>> = {
  executive: [{ pattern: /(?<!\p{L})in Bezug auf(?!\p{L})/giu, replacements: ['zu'], category: 'style', reason: '"Zu" ist eine knappe Alternative.' }],
  conversational: [{ pattern: /(?<!\p{L})des Weiteren(?!\p{L})/giu, replacements: ['außerdem'], category: 'style', reason: '"Außerdem" klingt natürlicher.' }],
  creative: [{ pattern: /(?<!\p{L})sehr gut(?!\p{L})/giu, replacements: ['hervorragend'], category: 'style', reason: 'Ein präziseres Adjektiv ersetzt die Verstärkung.' }],
};

function matchCase(source: string, target: string): string {
  if (!target) return target;
  if (source === source.toUpperCase() && source !== source.toLowerCase()) {
    return target.toUpperCase();
  }
  if (source[0] && source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function expandReplacementTemplate(template: string, match: RegExpExecArray): string {
  let out = template;
  for (let i = 1; i < match.length; i++) {
    out = out.replace(`$${i}`, match[i] ?? '');
  }
  return out;
}

export function getStyleProfile(
  styleId: StyleId,
  personalStyle: PersonalStyleData
): StyleProfile {
  if (styleId === 'personal') {
    return {
      id: 'personal',
      name: personalStyle.voiceTitle || 'My Personal Style',
      shortLabel: 'Personal',
      description: personalStyle.summary,
      cadenceRule: `Target ~${personalStyle.avgSentenceWords} words/sentence · ${personalStyle.formality} register`,
      formality: personalStyle.formality,
      sampleExcerpt: personalStyle.sampleText,
      preferredPairs: personalStyle.preferredPairs,
    };
  }
  return GENERAL_STYLES.find((s) => s.id === styleId) ?? GENERAL_STYLES[0];
}

export interface AnalyzeLocalOptions {
  styleId: StyleId;
  personalStyle: PersonalStyleData;
  customRules?: CustomReplacementRule[];
  ignoredWords?: string[];
  dismissedIds?: string[];
  languageMode?: LanguageMode;
}

export function analyzeTextLocally(text: string, options: AnalyzeLocalOptions): Suggestion[] {
  if (!text || !text.trim()) {
    return [];
  }

  const ignoredSet = new Set((options.ignoredWords ?? []).map((w) => w.toLowerCase()));
  const dismissedSet = new Set(options.dismissedIds ?? []);
  const candidates: Suggestion[] = [];
  const language = resolveLanguage(text, options.languageMode ?? 'en');

  // 1. Standalone lowercase "i"
  const pronounRegex = /(^|[\s(])i(?=['’](?:m|s|d|ll|ve|re)\b|[\s,.!?;:)]|$)/g;
  let match: RegExpExecArray | null;
  while (language === 'en' && (match = pronounRegex.exec(text)) !== null) {
    const prefixLen = match[1].length;
    const start = match.index + prefixLen;
    const end = start + 1;
    const original = text.slice(start, end);
    const id = `grammar-i-${start}`;
    if (!ignoredSet.has(original.toLowerCase()) && !dismissedSet.has(id)) {
      candidates.push({
        id,
        start,
        end,
        original,
        replacements: ['I'],
        category: 'grammar',
        reason: 'Capitalize the first-person pronoun "I".',
        source: 'local',
      });
    }
  }

  // 2. Sentence-start lowercase after punctuation
  const capRegex = /(^|[.!?]\s+)([a-z])/g;
  while (language === 'en' && (match = capRegex.exec(text)) !== null) {
    const start = match.index + match[1].length;
    const end = start + 1;
    const original = text.slice(start, end);
    // Avoid flagging inside standalone lowercase "i" already flagged above
    const id = `grammar-cap-${start}`;
    if (!dismissedSet.has(id) && original !== 'i') {
      candidates.push({
        id,
        start,
        end,
        original,
        replacements: [original.toUpperCase()],
        category: 'grammar',
        reason: 'Capitalize the first word of a sentence.',
        source: 'local',
      });
    }
  }

  // 3. Grammar rules
  const languageRules = language === 'en'
    ? [...GRAMMAR_RULES, ...CLARITY_RULES]
    : language === 'de' ? [...GERMAN_RULES, ...(GERMAN_STYLE_RULES[options.styleId] ?? [])] : [];
  for (const rule of languageRules) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    while ((match = regex.exec(text)) !== null) {
      const original = match[0];
      const start = match.index;
      const end = start + original.length;
      if (ignoredSet.has(original.toLowerCase())) continue;

      const id = `${rule.category}-${start}-${original.toLowerCase()}`;
      if (dismissedSet.has(id)) continue;

      const replacements = rule.replacements.map((tpl) => {
        const expanded = expandReplacementTemplate(tpl, match!);
        return matchCase(original, expanded);
      });

      candidates.push({
        id,
        start,
        end,
        original,
        replacements,
        category: rule.category,
        reason: rule.reason,
        source: 'local',
      });
    }
  }

  // 4. Custom user rules
  for (const rule of options.customRules ?? []) {
    if (!rule.enabled || !rule.avoid.trim() || !rule.prefer.trim()) continue;
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(rule.avoid.trim())}(?![\\p{L}\\p{N}_])`, 'giu');
    while ((match = regex.exec(text)) !== null) {
      const original = match[0];
      const start = match.index;
      const end = start + original.length;
      if (ignoredSet.has(original.toLowerCase())) continue;

      const id = `custom-${rule.id}-${start}`;
      if (dismissedSet.has(id)) continue;

      candidates.push({
        id,
        start,
        end,
        original,
        replacements: [matchCase(original, rule.prefer.trim())],
        category: 'style',
        reason: rule.reason || `Personal rule: replace "${rule.avoid}" with "${rule.prefer}".`,
        source: 'custom',
      });
    }
  }

  // 6. Style-specific word replacements
  const profile = getStyleProfile(options.styleId, options.personalStyle);
  for (const pair of (language === 'en' || options.styleId === 'personal' ? profile.preferredPairs : [])) {
    if (!pair.avoid.trim() || !pair.prefer.trim()) continue;
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(pair.avoid.trim())}(?![\\p{L}\\p{N}_])`, 'giu');
    while ((match = regex.exec(text)) !== null) {
      const original = match[0];
      const start = match.index;
      const end = start + original.length;
      if (ignoredSet.has(original.toLowerCase())) continue;

      const id = `style-${options.styleId}-${start}-${original.toLowerCase()}`;
      if (dismissedSet.has(id)) continue;

      candidates.push({
        id,
        start,
        end,
        original,
        replacements: [matchCase(original, pair.prefer)],
        category: 'style',
        reason: `${profile.shortLabel} style: ${pair.reason}`,
        source: 'local',
      });
    }
  }

  // Resolve overlapping spans: prioritize grammar > custom > clarity > style, then earlier start
  const priority: Record<SuggestionCategory, number> = {
    grammar: 3,
    clarity: 2,
    style: 1,
  };

  candidates.sort((a, b) => {
    const srcScoreA = a.source === 'custom' ? 2.5 : priority[a.category];
    const srcScoreB = b.source === 'custom' ? 2.5 : priority[b.category];
    if (srcScoreB !== srcScoreA) return srcScoreB - srcScoreA;
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  const accepted: Suggestion[] = [];
  for (const item of candidates) {
    const overlaps = accepted.some(
      (existing) => item.start < existing.end && item.end > existing.start
    );
    if (!overlaps) {
      accepted.push(item);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export interface RawAiSuggestion {
  original: string;
  replacements: string[];
  category: string;
  reason: string;
}

export function mergeAiSuggestions(
  text: string,
  localSuggestions: Suggestion[],
  aiRawSuggestions: RawAiSuggestion[],
  ignoredWords: string[] = [],
  dismissedIds: string[] = []
): Suggestion[] {
  const ignoredSet = new Set(ignoredWords.map((w) => w.toLowerCase()));
  const dismissedSet = new Set(dismissedIds);
  const merged = [...localSuggestions];

  for (const raw of aiRawSuggestions) {
    if (!raw.original || !Array.isArray(raw.replacements) || raw.replacements.length === 0) {
      continue;
    }
    if (ignoredSet.has(raw.original.toLowerCase())) continue;

    // Find non-overlapping occurrence in text
    let searchFrom = 0;
    let foundIdx = -1;
    while (searchFrom < text.length) {
      const idx = text.indexOf(raw.original, searchFrom);
      if (idx === -1) break;
      const end = idx + raw.original.length;
      const overlaps = merged.some((m) => idx < m.end && end > m.start);
      if (!overlaps) {
        foundIdx = idx;
        break;
      }
      searchFrom = idx + 1;
    }

    if (foundIdx === -1) continue;

    const category: SuggestionCategory =
      raw.category === 'grammar' || raw.category === 'clarity' || raw.category === 'style'
        ? raw.category
        : 'style';

    const id = `ai-${foundIdx}-${raw.original.toLowerCase().slice(0, 24)}`;
    if (dismissedSet.has(id)) continue;

    merged.push({
      id,
      start: foundIdx,
      end: foundIdx + raw.original.length,
      original: raw.original,
      replacements: raw.replacements.slice(0, 3),
      category,
      reason: raw.reason,
      source: 'ai',
    });
  }

  return merged.sort((a, b) => a.start - b.start);
}

export function applySuggestion(
  text: string,
  suggestion: Suggestion,
  replacement: string
): string {
  const before = text.slice(0, suggestion.start);
  const after = text.slice(suggestion.end);

  if (replacement === '') {
    // Cleanly remove filler word without leaving double spaces
    const trimmedBefore = before.replace(/[ \t]+$/, '');
    const trimmedAfter = after.replace(/^[ \t]+/, '');
    if (trimmedBefore.length > 0 && trimmedAfter.length > 0 && !/^[,.!?;:]/.test(trimmedAfter)) {
      return `${trimmedBefore} ${trimmedAfter}`;
    }
    return `${trimmedBefore}${trimmedAfter}`;
  }

  return `${before}${replacement}${after}`;
}

export function computeTextMetrics(text: string, suggestions: Suggestion[]): TextMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      sentences: 0,
      avgSentenceLength: 0,
      readingTimeLabel: '0 sec',
      styleAlignment: 100,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const sentenceParts = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const sentences = Math.max(1, sentenceParts.length);
  const avgSentenceLength = Math.round(words / sentences);

  const seconds = Math.max(5, Math.round((words / 220) * 60));
  const readingTimeLabel = seconds < 60 ? `${seconds} sec` : `${Math.ceil(seconds / 60)} min`;

  const penalty = suggestions.reduce((acc, s) => {
    if (s.category === 'grammar') return acc + 7;
    if (s.category === 'clarity') return acc + 4;
    return acc + 3;
  }, 0);
  const styleAlignment = Math.max(35, Math.min(100, 100 - penalty));

  return {
    words,
    characters,
    sentences,
    avgSentenceLength,
    readingTimeLabel,
    styleAlignment,
  };
}

export function extractLocalStyleTraits(samples: string): PersonalStyleData {
  const trimmed = samples.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgSentenceWords = Math.max(6, Math.round(words.length / Math.max(1, sentences.length)));

  const contractions = (trimmed.match(/\b\w+['’]\w+\b/g) ?? []).length;
  const contractionRate = Math.round((contractions / Math.max(1, words.length)) * 1000) / 10;

  const formality: PersonalStyleData['formality'] =
    contractionRate >= 1.5 || avgSentenceWords <= 13
      ? 'Casual'
      : avgSentenceWords >= 21 && contractionRate < 0.5
        ? 'Formal'
        : 'Balanced';

  const preferredPairs: WordPreferencePair[] = [
    {
      avoid: 'utilize',
      prefer: 'use',
      reason: 'Aligned with your clear word-choice profile.',
    },
    {
      avoid: 'in order to',
      prefer: 'to',
      reason: `Keeps sentences near your ~${avgSentenceWords}-word average.`,
    },
  ];

  if (formality === 'Casual') {
    preferredPairs.push(
      { avoid: 'assist', prefer: 'help', reason: 'Fits your approachable, conversational voice.' },
      { avoid: 'commence', prefer: 'start', reason: 'Matches your direct phrasing.' },
      { avoid: 'cannot', prefer: "can't", reason: 'Matches your natural contraction cadence.' }
    );
  } else if (formality === 'Formal') {
    preferredPairs.push(
      { avoid: 'get', prefer: 'obtain', reason: 'Matches your structured, formal diction.' },
      { avoid: 'show', prefer: 'demonstrate', reason: 'Fits your analytical vocabulary.' },
      { avoid: 'a lot of', prefer: 'substantial', reason: 'Preserves formal precision.' }
    );
  } else {
    preferredPairs.push(
      { avoid: 'assist', prefer: 'help', reason: 'Maintains crisp, balanced clarity.' },
      { avoid: 'endeavor', prefer: 'aim', reason: 'Matches your practical tone.' },
      { avoid: 'talk about', prefer: 'discuss', reason: 'Balanced professional phrasing.' }
    );
  }

  if (detectLanguage(samples) === 'de') {
    preferredPairs.splice(0, preferredPairs.length,
      { avoid: 'zum jetzigen Zeitpunkt', prefer: 'jetzt', reason: 'Kürzer und klarer formuliert.' },
      { avoid: 'des Weiteren', prefer: 'außerdem', reason: 'Eine natürliche Verbindung.' },
    );
  }

  const voiceTitle =
    formality === 'Casual'
      ? 'Personal Direct & Warm'
      : formality === 'Formal'
        ? 'Personal Structured & Analytical'
        : 'Personal Clear & Balanced';

  return {
    voiceTitle,
    summary: `Calibrated from ${words.length} words across ${Math.max(1, sentences.length)} sentences (${avgSentenceWords} words/sentence avg, ${formality.toLowerCase()} tone).`,
    formality,
    sampleText: trimmed,
    avgSentenceWords,
    contractionRate,
    preferredPairs,
    updatedAt: new Date().toISOString(),
  };
}
