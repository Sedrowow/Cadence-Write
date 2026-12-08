import React, { useMemo, useRef } from 'react';
import type { Suggestion, SuggestionCategory } from '../types/writing';

interface HighlightedEditorProps {
  text: string;
  onChange: (nextText: string) => void;
  suggestions: Suggestion[];
  activeSuggestionId: string | null;
  onSelectSuggestion: (id: string | null) => void;
  onApplySuggestion: (suggestion: Suggestion, replacement: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  minHeightClass?: string;
}

function getUnderlineClass(category: SuggestionCategory, isActive: boolean): string {
  const activeRing = isActive ? ' ring-2 ring-blue-600/35' : '';
  if (category === 'grammar') return `underline-grammar${activeRing}`;
  if (category === 'clarity') return `underline-clarity${activeRing}`;
  return `underline-style${activeRing}`;
}

export const HighlightedEditor: React.FC<HighlightedEditorProps> = ({
  text,
  onChange,
  suggestions,
  activeSuggestionId,
  onSelectSuggestion,
  onApplySuggestion,
  placeholder = 'Start typing or paste your draft here to check grammar, clarity, and style-matched word choices...',
  ariaLabel = 'Document editor',
  minHeightClass = 'min-h-[260px] md:min-h-[380px]',
}) => {
  const backdropRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleScroll = () => {
    if (backdropRef.current && textareaRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleCaretUpdate = () => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const hit = suggestions.find((s) => pos >= s.start && pos <= s.end);
    if (hit) {
      onSelectSuggestion(hit.id);
    }
  };

  const segments = useMemo(() => {
    if (!text) return [];
    const sorted = [...suggestions].sort((a, b) => a.start - b.start);
    const parts: Array<{ key: string; content: string; suggestion?: Suggestion }> = [];
    let cursor = 0;

    for (const s of sorted) {
      if (s.start < cursor || s.start >= text.length || s.end > text.length) {
        continue;
      }
      if (s.start > cursor) {
        parts.push({
          key: `plain-${cursor}`,
          content: text.slice(cursor, s.start),
        });
      }
      parts.push({
        key: s.id,
        content: text.slice(s.start, s.end),
        suggestion: s,
      });
      cursor = s.end;
    }

    if (cursor < text.length) {
      parts.push({
        key: `plain-${cursor}`,
        content: text.slice(cursor),
      });
    }

    return parts;
  }, [text, suggestions]);

  const activeSuggestion = useMemo(
    () => suggestions.find((s) => s.id === activeSuggestionId) ?? null,
    [suggestions, activeSuggestionId]
  );

  return (
    <div className="flex flex-col">
      {activeSuggestion && (
        <div
          role="region"
          aria-label="Active inline word replacement"
          className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 min-w-0">
            <span className="font-semibold text-slate-900">
              {activeSuggestion.category === 'grammar'
                ? 'Grammar'
                : activeSuggestion.category === 'clarity'
                  ? 'Clarity'
                  : 'Style Fit'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="line-through text-slate-500 font-mono">
              {activeSuggestion.original}
            </span>
            <span aria-hidden="true">→</span>
            <span className="text-slate-600 truncate max-w-md">{activeSuggestion.reason}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeSuggestion.replacements.map((rep, idx) => (
              <button
                key={`${activeSuggestion.id}-inline-${idx}`}
                type="button"
                onClick={() => onApplySuggestion(activeSuggestion, rep)}
                className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                {rep === '' ? 'Remove word' : rep}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`relative w-full ${minHeightClass} overflow-hidden`}>
        <div
          ref={backdropRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 p-6 overflow-y-auto whitespace-pre-wrap break-words editor-typography text-transparent select-none ${minHeightClass}`}
        >
          {segments.map((seg) =>
            seg.suggestion ? (
              <mark
                key={seg.key}
                className={`text-transparent ${getUnderlineClass(
                  seg.suggestion.category,
                  seg.suggestion.id === activeSuggestionId
                )}`}
              >
                {seg.content}
              </mark>
            ) : (
              <span key={seg.key}>{seg.content}</span>
            )
          )}
          {text.endsWith('\n') ? '\n' : ''}
        </div>

        <textarea
          ref={textareaRef}
          aria-label={ariaLabel}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onClick={handleCaretUpdate}
          onKeyUp={handleCaretUpdate}
          placeholder={placeholder}
          spellCheck={false}
          className={`relative z-10 w-full h-full ${minHeightClass} p-6 bg-transparent resize-y editor-typography text-slate-900 placeholder:text-slate-400 focus:outline-none caret-slate-900`}
        />
      </div>
    </div>
  );
};
