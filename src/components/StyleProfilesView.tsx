import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { GENERAL_STYLES } from '../data/presets';
import { extractLocalStyleTraits } from '../utils/analyzer';
import type {
  CustomReplacementRule,
  PersonalStyleData,
  StyleId,
} from '../types/writing';

interface StyleProfilesViewProps {
  activeStyleId: StyleId;
  onSelectStyle: (id: StyleId) => void;
  personalStyle: PersonalStyleData;
  onUpdatePersonalStyle: (next: PersonalStyleData) => void;
  customRules: CustomReplacementRule[];
  onAddCustomRule: (rule: Omit<CustomReplacementRule, 'id' | 'enabled'>) => void;
  onToggleCustomRule: (id: string) => void;
  onDeleteCustomRule: (id: string) => void;
  ignoredWords: string[];
  onRemoveIgnoredWord: (word: string) => void;
}

export const StyleProfilesView: React.FC<StyleProfilesViewProps> = ({
  activeStyleId,
  onSelectStyle,
  personalStyle,
  onUpdatePersonalStyle,
  customRules,
  onAddCustomRule,
  onToggleCustomRule,
  onDeleteCustomRule,
  ignoredWords,
  onRemoveIgnoredWord,
}) => {
  const [sampleInput, setSampleInput] = useState(personalStyle.sampleText);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationNote, setCalibrationNote] = useState<string | null>(null);
  const [avoidInput, setAvoidInput] = useState('');
  const [preferInput, setPreferInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');

  const handleCalibrate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sampleInput.trim().length < 40) {
      setCalibrationNote('Please paste at least 40 characters of your own writing to calibrate.');
      return;
    }

    const localTraits = extractLocalStyleTraits(sampleInput);
    onUpdatePersonalStyle(localTraits);
    setCalibrating(true);
    setCalibrationNote(null);

    try {
      const res = await fetch('/api/calibrate-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ samples: sampleInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCalibrationNote(
          data.error || 'Local voice traits calibrated. Connect GEMINI_API_KEY for AI nuance extraction.'
        );
      } else {
        onUpdatePersonalStyle({
          ...localTraits,
          voiceTitle: data.voiceTitle || localTraits.voiceTitle,
          summary: data.summary || localTraits.summary,
          formality:
            data.formality === 'Casual' ||
            data.formality === 'Balanced' ||
            data.formality === 'Formal'
              ? data.formality
              : localTraits.formality,
          preferredPairs:
            Array.isArray(data.preferredPairs) && data.preferredPairs.length > 0
              ? data.preferredPairs
              : localTraits.preferredPairs,
          updatedAt: new Date().toISOString(),
        });
        onSelectStyle('personal');
        setCalibrationNote('Your personal writing style has been calibrated and activated.');
      }
    } catch {
      setCalibrationNote('Local voice traits calibrated and saved.');
    } finally {
      setCalibrating(false);
    }
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!avoidInput.trim() || !preferInput.trim()) return;
    onAddCustomRule({
      avoid: avoidInput.trim(),
      prefer: preferInput.trim(),
      reason: reasonInput.trim() || `Prefer "${preferInput.trim()}" over "${avoidInput.trim()}".`,
    });
    setAvoidInput('');
    setPreferInput('');
    setReasonInput('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-5">
          <h1 className="font-display text-lg font-semibold text-slate-900">
            Writing Styles &amp; Word Replacement Profiles
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pick a general style preset or calibrate your own personal writing voice to control which words Cadence suggests replacing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {GENERAL_STYLES.map((style) => {
            const isSelected = activeStyleId === style.id;
            return (
              <div
                key={style.id}
                className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/35'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      {style.name}
                    </h2>
                    <span className="text-xs text-slate-500">{style.formality}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{style.description}</p>
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-700">
                      Sample word swaps
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      {style.preferredPairs
                        .slice(0, 3)
                        .map((p) => `${p.avoid} → ${p.prefer}`)
                        .join(' · ')}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectStyle(style.id)}
                  className={`w-full py-2 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isSelected ? 'Active Style' : `Use ${style.shortLabel}`}
                </button>
              </div>
            );
          })}

          {/* Personal Voice Card */}
          <div
            className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
              activeStyleId === 'personal'
                ? 'border-blue-600 bg-blue-50/35'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  {personalStyle.voiceTitle}
                </h2>
                <span className="text-xs text-slate-500">{personalStyle.formality}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{personalStyle.summary}</p>
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="text-[11px] font-semibold text-slate-700">
                  Calibrated swaps ({personalStyle.preferredPairs.length})
                </div>
                <div className="text-xs text-slate-600 font-mono">
                  {personalStyle.preferredPairs
                    .slice(0, 3)
                    .map((p) => `${p.avoid} → ${p.prefer}`)
                    .join(' · ')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectStyle('personal')}
              className={`w-full py-2 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeStyleId === 'personal'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {activeStyleId === 'personal' ? 'Active Personal Style' : 'Use Personal Style'}
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Calibrate Personal Style */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Calibrate My Personal Writing Style
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Paste 1–3 paragraphs you have written (emails, memos, or docs). Cadence learns your sentence cadence and preferred vocabulary.
            </p>
          </div>

          <form onSubmit={handleCalibrate} className="space-y-3">
            <div>
              <label htmlFor="personal-sample-input" className="sr-only">
                Personal writing sample
              </label>
              <textarea
                id="personal-sample-input"
                aria-label="Personal writing sample"
                rows={5}
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
                placeholder="Paste a paragraph of your natural writing here..."
                className="w-full p-3.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 tabular-nums">
                Current profile: {personalStyle.avgSentenceWords} words/sentence ·{' '}
                {personalStyle.formality}
              </div>
              <button
                type="submit"
                disabled={calibrating}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {calibrating ? 'Calibrating...' : 'Calibrate My Style'}
              </button>
            </div>
          </form>

          {calibrationNote && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{calibrationNote}</span>
            </div>
          )}
        </section>

        {/* Custom Word Replacement Rules & Ignored Dictionary */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Custom Word Replacement Rules
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Define specific words or phrases to always replace while typing in the studio or desktop apps.
            </p>
          </div>

          <form onSubmit={handleAddRule} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="rule-avoid" className="block text-[11px] font-medium text-slate-600 mb-1">
                Avoid word
              </label>
              <input
                id="rule-avoid"
                type="text"
                value={avoidInput}
                onChange={(e) => setAvoidInput(e.target.value)}
                placeholder="e.g. synergy"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="rule-prefer" className="block text-[11px] font-medium text-slate-600 mb-1">
                Replace with
              </label>
              <input
                id="rule-prefer"
                type="text"
                value={preferInput}
                onChange={(e) => setPreferInput(e.target.value)}
                placeholder="e.g. collaboration"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Rule
              </button>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="rule-reason" className="sr-only">
                Optional rule reason
              </label>
              <input
                id="rule-reason"
                type="text"
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Optional note (e.g. Keep client proposals free of jargon)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </form>

          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {customRules.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                No custom replacement rules added yet.
              </p>
            ) : (
              customRules.map((rule) => (
                <div
                  key={rule.id}
                  className="py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => onToggleCustomRule(rule.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span className={rule.enabled ? 'text-slate-900' : 'text-slate-400 line-through'}>
                      <span className="font-mono">{rule.avoid}</span> →{' '}
                      <span className="font-mono font-semibold">{rule.prefer}</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomRule(rule.id)}
                    aria-label={`Delete custom rule "${rule.avoid}"`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">
              Ignored Dictionary ({ignoredWords.length})
            </h3>
            {ignoredWords.length === 0 ? (
              <p className="text-xs text-slate-500">
                Words you ignore from the suggestions panel will appear here.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {ignoredWords.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => onRemoveIgnoredWord(word)}
                    aria-label={`Remove "${word}" from ignored dictionary`}
                    className="px-2.5 py-1 text-xs font-mono text-slate-700 bg-slate-100 hover:bg-red-50 hover:text-red-700 rounded transition-colors cursor-pointer"
                  >
                    {word} ×
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
