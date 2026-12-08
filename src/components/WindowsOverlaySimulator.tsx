import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  Mail,
  MessageSquare,
  FileText,
  Check,
  Minus,
  Square,
  X,
} from 'lucide-react';
import { HighlightedEditor } from './HighlightedEditor';
import { GENERAL_STYLES } from '../data/presets';
import { analyzeTextLocally, applySuggestion } from '../utils/analyzer';
import { languageLabel, resolveLanguage, type LanguageMode } from '../utils/language';
import type {
  CustomReplacementRule,
  PersonalStyleData,
  SimulatedAppId,
  SimulatedAppState,
  StyleId,
  Suggestion,
} from '../types/writing';

interface WindowsOverlaySimulatorProps {
  apps: SimulatedAppState[];
  activeAppId: SimulatedAppId;
  onSelectApp: (id: SimulatedAppId) => void;
  onUpdateAppText: (id: SimulatedAppId, text: string) => void;
  appStyles: Record<SimulatedAppId, StyleId>;
  onChangeAppStyle: (id: SimulatedAppId, styleId: StyleId) => void;
  personalStyle: PersonalStyleData;
  customRules: CustomReplacementRule[];
  ignoredWords: string[];
  languageMode: LanguageMode;
  onResetApps: () => void;
}

const APP_ICONS: Record<SimulatedAppId, React.ReactNode> = {
  outlook: <Mail className="w-4 h-4" aria-hidden="true" />,
  teams: <MessageSquare className="w-4 h-4" aria-hidden="true" />,
  wordpad: <FileText className="w-4 h-4" aria-hidden="true" />,
  edge: <Globe className="w-4 h-4" aria-hidden="true" />,
};

export const WindowsOverlaySimulator: React.FC<WindowsOverlaySimulatorProps> = ({
  apps,
  activeAppId,
  onSelectApp,
  onUpdateAppText,
  appStyles,
  onChangeAppStyle,
  personalStyle,
  customRules,
  ignoredWords,
  languageMode,
  onResetApps,
}) => {
  const [overlayExpanded, setOverlayExpanded] = useState(true);
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const activeApp = apps.find((a) => a.id === activeAppId) ?? apps[0];
  const activeStyleId = appStyles[activeApp.id] ?? activeApp.recommendedStyle;

  const suggestions = useMemo(
    () =>
      analyzeTextLocally(activeApp.text, {
        styleId: activeStyleId,
        personalStyle,
        customRules,
        ignoredWords,
        dismissedIds,
        languageMode,
      }),
    [activeApp.text, activeStyleId, personalStyle, customRules, ignoredWords, dismissedIds, languageMode]
  );

  const activeStyleLabel =
    activeStyleId === 'personal'
      ? personalStyle.voiceTitle
      : GENERAL_STYLES.find((s) => s.id === activeStyleId)?.name ?? 'Executive Concise';

  const handleApply = (suggestion: Suggestion, replacement: string) => {
    const updated = applySuggestion(activeApp.text, suggestion, replacement);
    onUpdateAppText(activeApp.id, updated);
    setActiveSuggestionId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-4">
        <div>
          <h1 className="font-display text-base font-semibold text-slate-900">
            Windows System-Wide Companion Simulation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            This is a demo, not a connection to other apps. For the real overlay, run the Windows companion and enable monitoring.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDismissedIds([]);
            onResetApps();
          }}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reset Demo Apps
        </button>
      </div>

      {/* Simulated Windows Desktop Frame */}
      <div className="bg-slate-200/80 border border-slate-300 rounded-2xl p-3 sm:p-5 space-y-3">
        {/* Active Application Window */}
        <div className="bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden">
          {/* Windows 11 Title Bar */}
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-blue-700 shrink-0">{APP_ICONS[activeApp.id]}</span>
              <span className="text-xs font-semibold text-slate-800 truncate">
                {activeApp.windowTitle}
              </span>
            </div>
            <div aria-hidden="true" className="hidden sm:flex items-center gap-3 text-slate-500 shrink-0">
              <Minus className="w-3.5 h-3.5" />
              <Square className="w-3 h-3" />
              <X className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* App-specific Context Header */}
          <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-600">
                <span className="font-semibold text-slate-800">{activeApp.title}</span>
                <span aria-hidden="true">·</span>
                <span>{activeApp.contextLabel}</span>
              </div>
              <div className="text-slate-500 font-mono truncate max-w-md">
                {activeApp.recipientOrChannel}
              </div>
            </div>
            <div className="text-sm font-medium text-slate-900">
              {activeApp.subjectOrHeader}
            </div>
          </div>

          {/* App Body + Docked Floating Windows Overlay */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] items-stretch">
            <div className="min-w-0">
              <HighlightedEditor
                text={activeApp.text}
                onChange={(next) => onUpdateAppText(activeApp.id, next)}
                suggestions={suggestions}
                activeSuggestionId={activeSuggestionId}
                onSelectSuggestion={setActiveSuggestionId}
                onApplySuggestion={handleApply}
                ariaLabel={`${activeApp.title} compose field`}
                minHeightClass="min-h-[240px] lg:min-h-[300px]"
              />
            </div>

            {/* Floating Windows Cadence Overlay Panel */}
            <div className="p-4 bg-slate-50/60 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-end">
              <div
                aria-label="Floating Cadence Windows Overlay"
                className="w-full bg-slate-900 text-slate-50 rounded-xl border border-slate-800 shadow-lg overflow-hidden"
              >
                <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Cadence Overlay
                    </span>
                    <span aria-hidden="true" className="text-slate-500">
                      ·
                    </span>
                    <span className="text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {suggestions.length === 0
                        ? '0 issues'
                        : `${suggestions.length} suggestion${suggestions.length === 1 ? '' : 's'}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOverlayExpanded((v) => !v)}
                    aria-expanded={overlayExpanded}
                    aria-label={overlayExpanded ? 'Collapse floating overlay' : 'Expand floating overlay'}
                    className="p-1 text-slate-300 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {overlayExpanded ? (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {overlayExpanded && (
                  <div className="p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="overlay-style-select"
                        className="text-xs text-slate-300 whitespace-nowrap"
                      >
                        Style
                      </label>
                      <select
                        id="overlay-style-select"
                        value={activeStyleId}
                        onChange={(e) =>
                          onChangeAppStyle(activeApp.id, e.target.value as StyleId)
                        }
                        className="px-2.5 py-1 text-xs font-medium bg-slate-800 text-white border border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer max-w-[210px] truncate"
                      >
                        {GENERAL_STYLES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                        <option value="personal">
                          Personal — {personalStyle.voiceTitle}
                        </option>
                      </select>
                    </div>
                    <p className="text-xs text-slate-400">
                      Language: {languageLabel(resolveLanguage(activeApp.text, languageMode))}
                    </p>

                    {suggestions.length === 0 ? (
                      <div className="py-3 px-3 bg-slate-800/70 rounded-lg flex items-center gap-2.5 text-xs text-slate-200">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Looking crisp for {activeStyleLabel}.</span>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                        {suggestions.slice(0, 4).map((item) => (
                          <div
                            key={item.id}
                            className="p-2.5 bg-slate-800/80 border border-slate-700/80 rounded-lg flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-white">
                                <span className="line-through text-slate-400 font-mono mr-1.5">
                                  {item.original}
                                </span>
                                <span aria-hidden="true" className="text-slate-500 mr-1.5">
                                  →
                                </span>
                                <span className="text-blue-300 font-semibold">
                                  {item.replacements[0] === '' ? 'Remove' : item.replacements[0]}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                                {item.reason}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleApply(item, item.replacements[0])}
                              aria-label={`Apply fix for "${item.original}" in ${activeApp.title}`}
                              className="px-2.5 py-1 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors shrink-0 cursor-pointer"
                            >
                              Apply
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Simulated Windows Taskbar */}
        <div
          role="tablist"
          aria-label="Simulated Windows Taskbar applications"
          className="bg-white/95 border border-slate-300 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {apps.map((app) => {
              const isSelected = app.id === activeApp.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectApp(app.id);
                    setActiveSuggestionId(null);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {APP_ICONS[app.id]}
                  <span>{app.title}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-600 px-2 tabular-nums whitespace-nowrap">
            Active: {activeApp.title} · {suggestions.length} pending
          </div>
        </div>
      </div>
    </div>
  );
};
