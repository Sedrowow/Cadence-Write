import React from 'react';
import { Check, CheckCheck, EyeOff, X } from 'lucide-react';
import type { Suggestion, SuggestionCategory } from '../types/writing';

export type FilterTab = 'all' | SuggestionCategory;

interface SuggestionsPanelProps {
  suggestions: Suggestion[];
  filter: FilterTab;
  onFilterChange: (filter: FilterTab) => void;
  activeSuggestionId: string | null;
  onSelectSuggestion: (id: string) => void;
  onApplySuggestion: (suggestion: Suggestion, replacement: string) => void;
  onDismissSuggestion: (id: string) => void;
  onIgnoreWord: (word: string) => void;
  onApplyAll: () => void;
  styleName: string;
  aiSummary: string | null;
}

const CATEGORY_META: Record<
  SuggestionCategory,
  { label: string; colorText: string; dotBg: string }
> = {
  grammar: {
    label: 'Grammar',
    colorText: 'text-red-700',
    dotBg: 'bg-red-600',
  },
  clarity: {
    label: 'Clarity',
    colorText: 'text-amber-700',
    dotBg: 'bg-amber-600',
  },
  style: {
    label: 'Style Word Swap',
    colorText: 'text-blue-700',
    dotBg: 'bg-blue-600',
  },
};

export const SuggestionsPanel: React.FC<SuggestionsPanelProps> = ({
  suggestions,
  filter,
  onFilterChange,
  activeSuggestionId,
  onSelectSuggestion,
  onApplySuggestion,
  onDismissSuggestion,
  onIgnoreWord,
  onApplyAll,
  styleName,
  aiSummary,
}) => {
  const counts = {
    all: suggestions.length,
    style: suggestions.filter((s) => s.category === 'style').length,
    grammar: suggestions.filter((s) => s.category === 'grammar').length,
    clarity: suggestions.filter((s) => s.category === 'clarity').length,
  };

  const visible =
    filter === 'all' ? suggestions : suggestions.filter((s) => s.category === filter);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'style', label: 'Style', count: counts.style },
    { id: 'grammar', label: 'Grammar', count: counts.grammar },
    { id: 'clarity', label: 'Clarity', count: counts.clarity },
  ];

  return (
    <aside
      aria-label="Writing suggestions and word replacements"
      className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Suggestions &amp; Word Swaps
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{styleName}</p>
        </div>

        {suggestions.length > 0 && (
          <button
            type="button"
            onClick={onApplyAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Apply All ({suggestions.length})
          </button>
        )}
      </div>

      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div
          role="tablist"
          aria-label="Filter suggestions by category"
          className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
        >
          {tabs.map((tab) => {
            const isSelected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onFilterChange(tab.id)}
                className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap text-center cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {aiSummary && (
        <div className="px-5 py-3 bg-blue-50/60 border-b border-slate-200 text-xs text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">Style Review: </span>
          {aiSummary}
        </div>
      )}

      <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <Check className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-slate-900">
              {suggestions.length === 0
                ? 'No corrections needed right now'
                : 'No suggestions in this category'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-[260px] mx-auto leading-relaxed">
              {suggestions.length === 0
                ? `Your draft aligns cleanly with ${styleName}. Keep typing or run Analyze Style for deeper vocabulary nuances.`
                : 'Switch tabs above to inspect other active suggestions.'}
            </p>
          </div>
        ) : (
          visible.map((item) => {
            const meta = CATEGORY_META[item.category];
            const isActive = item.id === activeSuggestionId;

            return (
              <div
                key={item.id}
                onClick={() => onSelectSuggestion(item.id)}
                className={`px-5 py-4 transition-colors cursor-pointer ${
                  isActive ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${meta.colorText}`}>{meta.label}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-500">
                      {item.source === 'ai'
                        ? 'AI Style Engine'
                        : item.source === 'custom'
                          ? 'Personal Rule'
                          : 'Instant Rule'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onIgnoreWord(item.original);
                      }}
                      aria-label={`Ignore "${item.original}" in dictionary`}
                      title="Ignore word in dictionary"
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismissSuggestion(item.id);
                      }}
                      aria-label={`Dismiss suggestion for "${item.original}"`}
                      title="Dismiss"
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="text-sm text-slate-900 mb-1.5">
                  <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 line-through mr-2">
                    {item.original}
                  </span>
                  <span className="text-xs text-slate-600">{item.reason}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  {item.replacements.map((rep, idx) => (
                    <button
                      key={`${item.id}-rep-${idx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onApplySuggestion(item, rep);
                      }}
                      aria-label={
                        rep === ''
                          ? `Remove "${item.original}"`
                          : `Replace "${item.original}" with "${rep}"`
                      }
                      className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-blue-600 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {rep === '' ? 'Remove filler' : rep}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
