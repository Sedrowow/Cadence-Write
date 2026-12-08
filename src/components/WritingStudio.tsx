import React from 'react';
import { Copy, Check, RotateCcw, Trash2 } from 'lucide-react';
import { HighlightedEditor } from './HighlightedEditor';
import { SuggestionsPanel, type FilterTab } from './SuggestionsPanel';
import { GENERAL_STYLES } from '../data/presets';
import { languageLabel, resolveLanguage, type LanguageMode } from '../utils/language';
import type {
  PersonalStyleData,
  StyleId,
  Suggestion,
  TextMetrics,
} from '../types/writing';

interface WritingStudioProps {
  text: string;
  onTextChange: (next: string) => void;
  styleId: StyleId;
  onStyleChange: (id: StyleId) => void;
  languageMode: LanguageMode;
  onLanguageChange: (mode: LanguageMode) => void;
  personalStyle: PersonalStyleData;
  suggestions: Suggestion[];
  filter: FilterTab;
  onFilterChange: (f: FilterTab) => void;
  activeSuggestionId: string | null;
  onSelectSuggestion: (id: string | null) => void;
  onApplySuggestion: (s: Suggestion, rep: string) => void;
  onDismissSuggestion: (id: string) => void;
  onIgnoreWord: (word: string) => void;
  onApplyAll: () => void;
  onLoadSample: () => void;
  onClearText: () => void;
  metrics: TextMetrics;
  aiSummary: string | null;
  aiError: string | null;
  onDismissAiError: () => void;
}

export const WritingStudio: React.FC<WritingStudioProps> = ({
  text,
  onTextChange,
  styleId,
  onStyleChange,
  languageMode,
  onLanguageChange,
  personalStyle,
  suggestions,
  filter,
  onFilterChange,
  activeSuggestionId,
  onSelectSuggestion,
  onApplySuggestion,
  onDismissSuggestion,
  onIgnoreWord,
  onApplyAll,
  onLoadSample,
  onClearText,
  metrics,
  aiSummary,
  aiError,
  onDismissAiError,
}) => {
  const [copied, setCopied] = React.useState(false);

  const activeStyleName =
    styleId === 'personal'
      ? personalStyle.voiceTitle || 'My Personal Style'
      : GENERAL_STYLES.find((s) => s.id === styleId)?.name ?? 'Executive Concise';

  const handleCopy = async () => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="space-y-5">
      <section
        aria-label="Writing style and editor controls"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-3.5"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="studio-style-select"
            className="text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            Target Writing Style
          </label>
          <select
            id="studio-style-select"
            value={styleId}
            onChange={(e) => onStyleChange(e.target.value as StyleId)}
            className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            {GENERAL_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.formality})
              </option>
            ))}
            <option value="personal">
              My Personal Style — {personalStyle.voiceTitle}
            </option>
          </select>

          <label htmlFor="studio-language-select" className="text-xs font-semibold text-slate-700">Language</label>
          <select id="studio-language-select" value={languageMode}
            onChange={(e) => onLanguageChange(e.target.value as LanguageMode)}
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg">
            <option value="auto">Auto ({languageLabel(resolveLanguage(text, 'auto'))})</option>
            <option value="en">English</option>
            <option value="de">German</option>
          </select>

          <div className="hidden xl:flex items-center gap-4 pl-3 border-l border-slate-200 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-red-600 inline-block" aria-hidden="true" />
              Grammar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
              Clarity
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 border-b-2 border-dashed border-blue-600 inline-block" aria-hidden="true" />
              Style Word Swap
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Load Sample
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Text
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClearText}
            disabled={!text.length}
            aria-label="Clear document editor"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 bg-slate-50 hover:bg-red-50 border border-slate-200 rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </section>

      {aiError && (
        <div
          role="alert"
          className="px-5 py-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-4 text-xs text-amber-900"
        >
          <span>{aiError}</span>
          <button
            type="button"
            onClick={onDismissAiError}
            className="font-semibold underline hover:no-underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        <section
          aria-label="Drafting canvas"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-base font-semibold text-slate-900">
                In-App Writing Studio
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Type below to see instant grammar fixes and word swaps tailored to{' '}
                <span className="font-medium text-slate-700">{activeStyleName}</span>.
              </p>
            </div>
            <div className="text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
              {metrics.styleAlignment}% style fit
            </div>
          </div>

          <HighlightedEditor
            text={text}
            onChange={onTextChange}
            suggestions={suggestions}
            activeSuggestionId={activeSuggestionId}
            onSelectSuggestion={onSelectSuggestion}
            onApplySuggestion={onApplySuggestion}
          />

          <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 tabular-nums">
            <div className="flex flex-wrap items-center gap-2">
              <span>{metrics.words} words</span>
              <span aria-hidden="true">·</span>
              <span>{metrics.sentences} sentences</span>
              <span aria-hidden="true">·</span>
              <span>{metrics.avgSentenceLength} words/sentence avg</span>
              <span aria-hidden="true">·</span>
              <span>{metrics.readingTimeLabel} read</span>
            </div>
            <div>Click any underlined word in the draft to inspect replacements</div>
          </div>
        </section>

        <SuggestionsPanel
          suggestions={suggestions}
          filter={filter}
          onFilterChange={onFilterChange}
          activeSuggestionId={activeSuggestionId}
          onSelectSuggestion={(id) => onSelectSuggestion(id)}
          onApplySuggestion={onApplySuggestion}
          onDismissSuggestion={onDismissSuggestion}
          onIgnoreWord={onIgnoreWord}
          onApplyAll={onApplyAll}
          styleName={activeStyleName}
          aiSummary={aiSummary}
        />
      </div>
    </div>
  );
};
