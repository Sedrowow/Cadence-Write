import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, type AppView } from './components/TopBar';
import { WritingStudio } from './components/WritingStudio';
import { WindowsOverlaySimulator } from './components/WindowsOverlaySimulator';
import { StyleProfilesView } from './components/StyleProfilesView';
import type { FilterTab } from './components/SuggestionsPanel';
import {
  DEFAULT_PERSONAL_STYLE,
  GENERAL_STYLES,
  INITIAL_SIMULATED_APPS,
  INITIAL_STUDIO_DRAFT,
} from './data/presets';
import {
  analyzeTextLocally,
  applySuggestion,
  computeTextMetrics,
  getStyleProfile,
  mergeAiSuggestions,
  type RawAiSuggestion,
} from './utils/analyzer';
import type {
  CustomReplacementRule,
  PersonalStyleData,
  SimulatedAppId,
  SimulatedAppState,
  StyleId,
  Suggestion,
} from './types/writing';
import { DEFAULT_CUSTOM_RULES, readStorage, STORAGE_KEYS } from './utils/storage';
import { resolveLanguage, type LanguageMode } from './utils/language';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('studio');
  const [text, setText] = useState<string>(() =>
    readStorage(STORAGE_KEYS.draft, INITIAL_STUDIO_DRAFT)
  );
  const [styleId, setStyleId] = useState<StyleId>(() =>
    readStorage(STORAGE_KEYS.styleId, 'executive')
  );
  const [languageMode, setLanguageMode] = useState<LanguageMode>(() =>
    readStorage(STORAGE_KEYS.languageMode, 'auto')
  );
  const [personalStyle, setPersonalStyle] = useState<PersonalStyleData>(() =>
    readStorage(STORAGE_KEYS.personalStyle, DEFAULT_PERSONAL_STYLE)
  );
  const [customRules, setCustomRules] = useState<CustomReplacementRule[]>(() =>
    readStorage(STORAGE_KEYS.customRules, DEFAULT_CUSTOM_RULES)
  );
  const [ignoredWords, setIgnoredWords] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.ignoredWords, [])
  );

  const [simApps, setSimApps] = useState<SimulatedAppState[]>(() =>
    readStorage(STORAGE_KEYS.simApps, INITIAL_SIMULATED_APPS)
  );
  const [activeAppId, setActiveAppId] = useState<SimulatedAppId>('outlook');
  const [appStyles, setAppStyles] = useState<Record<SimulatedAppId, StyleId>>(() =>
    readStorage(STORAGE_KEYS.appStyles, {
      outlook: 'executive',
      teams: 'conversational',
      wordpad: 'technical',
      edge: 'creative',
    })
  );

  const [filter, setFilter] = useState<FilterTab>('all');
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [aiRawSuggestions, setAiRawSuggestions] = useState<RawAiSuggestion[]>([]);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const analysisController = useRef<AbortController | null>(null);

  useEffect(() => {
    analysisController.current?.abort();
    analysisController.current = null;
    setIsAnalyzing(false);
    setAiRawSuggestions([]);
    setAiSummary(null);
    return () => analysisController.current?.abort();
  }, [text, styleId, languageMode, personalStyle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(text));
    } catch {
      // ignore storage quota errors
    }
  }, [text]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.styleId, JSON.stringify(styleId));
    } catch {
      // ignore
    }
  }, [styleId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.languageMode, JSON.stringify(languageMode));
    } catch {
      // ignore storage quota errors
    }
  }, [languageMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.personalStyle, JSON.stringify(personalStyle));
    } catch {
      // ignore
    }
  }, [personalStyle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customRules, JSON.stringify(customRules));
    } catch {
      // ignore
    }
  }, [customRules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ignoredWords, JSON.stringify(ignoredWords));
    } catch {
      // ignore
    }
  }, [ignoredWords]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.simApps, JSON.stringify(simApps));
    } catch {
      // ignore
    }
  }, [simApps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.appStyles, JSON.stringify(appStyles));
    } catch {
      // ignore
    }
  }, [appStyles]);

  const localSuggestions = useMemo(
    () =>
      analyzeTextLocally(text, {
        styleId,
        personalStyle,
        customRules,
        ignoredWords,
        dismissedIds,
        languageMode,
      }),
    [text, styleId, personalStyle, customRules, ignoredWords, dismissedIds, languageMode]
  );

  const suggestions = useMemo(
    () =>
      mergeAiSuggestions(text, localSuggestions, aiRawSuggestions, ignoredWords, dismissedIds),
    [text, localSuggestions, aiRawSuggestions, ignoredWords, dismissedIds]
  );

  const metrics = useMemo(() => computeTextMetrics(text, suggestions), [text, suggestions]);

  const handleApplySuggestion = (suggestion: Suggestion, replacement: string) => {
    const nextText = applySuggestion(text, suggestion, replacement);
    setText(nextText);
    setActiveSuggestionId(null);
  };

  const handleApplyAll = () => {
    if (suggestions.length === 0) return;
    const sortedDesc = [...suggestions].sort((a, b) => b.start - a.start);
    let working = text;
    for (const s of sortedDesc) {
      if (s.replacements.length > 0) {
        working = applySuggestion(working, s, s.replacements[0]);
      }
    }
    setText(working);
    setActiveSuggestionId(null);
  };

  const handleDismissSuggestion = (id: string) => {
    setDismissedIds((prev) => [...prev, id]);
    if (activeSuggestionId === id) {
      setActiveSuggestionId(null);
    }
  };

  const handleIgnoreWord = (word: string) => {
    const clean = word.trim();
    if (!clean) return;
    setIgnoredWords((prev) =>
      prev.some((w) => w.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
    setActiveSuggestionId(null);
  };

  const handleStyleChange = (nextStyleId: StyleId) => {
    setStyleId(nextStyleId);
    setAiRawSuggestions([]);
    setAiSummary(null);
    setActiveSuggestionId(null);
  };

  const handleRunDeepCheck = async () => {
    if (activeView !== 'studio') {
      setActiveView('studio');
    }
    if (!text.trim()) return;

    const profile = getStyleProfile(styleId, personalStyle);
    const controller = new AbortController();
    analysisController.current = controller;
    setIsAnalyzing(true);
    setAiError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          styleName: profile.name,
          styleDescription: profile.description,
          personalSummary: styleId === 'personal' ? personalStyle.summary : undefined,
          preferredPairs: resolveLanguage(text, languageMode) === 'de' && styleId !== 'personal'
            ? [] : profile.preferredPairs,
          language: resolveLanguage(text, languageMode),
        }),
      });

      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setAiError(data.error || 'Unable to run AI deep style analysis right now.');
        return;
      }

      if (Array.isArray(data.suggestions)) {
        setAiRawSuggestions(data.suggestions);
      }
      if (typeof data.summary === 'string' && data.summary.trim()) {
        setAiSummary(data.summary.trim());
      }
    } catch {
      if (!controller.signal.aborted) {
        setAiError('Network error while connecting to the style analysis service.');
      }
    } finally {
      if (analysisController.current === controller) {
        analysisController.current = null;
        setIsAnalyzing(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onRunDeepCheck={handleRunDeepCheck}
        isAnalyzing={isAnalyzing}
        canAnalyze={text.trim().length > 0}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeView === 'studio' && (
          <WritingStudio
            text={text}
            onTextChange={(next) => {
              setText(next);
              if (aiRawSuggestions.length > 0) {
                setAiRawSuggestions([]);
              }
            }}
            styleId={styleId}
            onStyleChange={handleStyleChange}
            languageMode={languageMode}
            onLanguageChange={(mode) => {
              setLanguageMode(mode);
              setAiRawSuggestions([]);
              setAiSummary(null);
              setActiveSuggestionId(null);
            }}
            personalStyle={personalStyle}
            suggestions={suggestions}
            filter={filter}
            onFilterChange={setFilter}
            activeSuggestionId={activeSuggestionId}
            onSelectSuggestion={setActiveSuggestionId}
            onApplySuggestion={handleApplySuggestion}
            onDismissSuggestion={handleDismissSuggestion}
            onIgnoreWord={handleIgnoreWord}
            onApplyAll={handleApplyAll}
            onLoadSample={() => {
              setText(INITIAL_STUDIO_DRAFT);
              setDismissedIds([]);
              setAiRawSuggestions([]);
              setAiSummary(null);
              setActiveSuggestionId(null);
            }}
            onClearText={() => {
              setText('');
              setDismissedIds([]);
              setAiRawSuggestions([]);
              setAiSummary(null);
              setActiveSuggestionId(null);
            }}
            metrics={metrics}
            aiSummary={aiSummary}
            aiError={aiError}
            onDismissAiError={() => setAiError(null)}
          />
        )}

        {activeView === 'overlay' && (
          <WindowsOverlaySimulator
            apps={simApps}
            activeAppId={activeAppId}
            onSelectApp={setActiveAppId}
            onUpdateAppText={(id, nextText) =>
              setSimApps((prev) =>
                prev.map((a) => (a.id === id ? { ...a, text: nextText } : a))
              )
            }
            appStyles={appStyles}
            onChangeAppStyle={(id, nextStyle) =>
              setAppStyles((prev) => ({ ...prev, [id]: nextStyle }))
            }
            personalStyle={personalStyle}
            customRules={customRules}
            ignoredWords={ignoredWords}
            languageMode={languageMode}
            onResetApps={() => setSimApps(INITIAL_SIMULATED_APPS)}
          />
        )}

        {activeView === 'profiles' && (
          <StyleProfilesView
            activeStyleId={styleId}
            onSelectStyle={(id) => {
              handleStyleChange(id);
              setActiveView('studio');
            }}
            personalStyle={personalStyle}
            onUpdatePersonalStyle={setPersonalStyle}
            customRules={customRules}
            onAddCustomRule={(rule) =>
              setCustomRules((prev) => [
                ...prev,
                {
                  ...rule,
                  id: `custom-${Date.now()}`,
                  enabled: true,
                },
              ])
            }
            onToggleCustomRule={(id) =>
              setCustomRules((prev) =>
                prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
              )
            }
            onDeleteCustomRule={(id) =>
              setCustomRules((prev) => prev.filter((r) => r.id !== id))
            }
            ignoredWords={ignoredWords}
            onRemoveIgnoredWord={(word) =>
              setIgnoredWords((prev) => prev.filter((w) => w !== word))
            }
          />
        )}
      </main>
    </div>
  );
}
