import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PERSONAL_STYLE } from '../data/presets';
import { analyzeTextLocally, applySuggestion, getStyleProfile } from '../utils/analyzer';
import { DEFAULT_CUSTOM_RULES, readStorage, STORAGE_KEYS } from '../utils/storage';
import { languageLabel, resolveLanguage, type LanguageMode } from '../utils/language';
import type { CustomReplacementRule, PersonalStyleData, StyleId, Suggestion } from '../types/writing';

type NativeMessage =
  | { type: 'snapshot'; revision: number; text: string }
  | { type: 'clear' | 'status'; status: string };

interface NativeBridge {
  postMessage: (message: object) => void;
  addEventListener: (type: 'message', listener: (event: MessageEvent<NativeMessage>) => void) => void;
  removeEventListener: (type: 'message', listener: (event: MessageEvent<NativeMessage>) => void) => void;
}

function getBridge(): NativeBridge | undefined {
  return (window as Window & { chrome?: { webview?: NativeBridge } }).chrome?.webview;
}

function readSettings() {
  return {
    styleId: readStorage<StyleId>(STORAGE_KEYS.styleId, 'executive'),
    personalStyle: readStorage<PersonalStyleData>(STORAGE_KEYS.personalStyle, DEFAULT_PERSONAL_STYLE),
    customRules: readStorage<CustomReplacementRule[]>(STORAGE_KEYS.customRules, DEFAULT_CUSTOM_RULES),
    ignoredWords: readStorage<string[]>(STORAGE_KEYS.ignoredWords, []),
    languageMode: readStorage<LanguageMode>(STORAGE_KEYS.languageMode, 'auto'),
  };
}

export function NativeOverlay() {
  const [settings, setSettings] = useState(readSettings);
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const [snapshot, setSnapshot] = useState<{ revision: number; text: string } | null>(null);
  const [status, setStatus] = useState('Monitoring is off.');
  const [pending, setPending] = useState(false);
  const bridge = getBridge();

  useEffect(() => {
    const onStorage = () => setSettings(readSettings());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!bridge) return;
    const onMessage = (event: MessageEvent<NativeMessage>) => {
      const message = event.data;
      if (!enabledRef.current) return;
      setPending(false);
      if (message.type === 'snapshot') {
        setSnapshot({ revision: message.revision, text: message.text });
        setStatus('Checking the focused field locally.');
      } else {
        if (message.type === 'clear') setSnapshot(null);
        setStatus(message.status);
      }
    };
    bridge.addEventListener('message', onMessage);
    return () => bridge.removeEventListener('message', onMessage);
  }, [bridge]);

  const suggestions = useMemo(
    () => snapshot ? analyzeTextLocally(snapshot.text, settings) : [],
    [snapshot, settings]
  );
  const profile = getStyleProfile(settings.styleId, settings.personalStyle);

  const toggleMonitoring = () => {
    const next = !enabled;
    enabledRef.current = next;
    setEnabled(next);
    setSnapshot(null);
    setPending(false);
    setStatus(next ? 'Select an editable text field in another app.' : 'Monitoring is off.');
    bridge?.postMessage({ type: 'enable', enabled: next });
  };

  const apply = (suggestion: Suggestion, replacement: string) => {
    if (!snapshot || !bridge) return;
    setPending(true);
    bridge.postMessage({
      type: 'apply',
      revision: snapshot.revision,
      text: applySuggestion(snapshot.text, suggestion, replacement),
    });
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Cadence Overlay</h1>
          <p className="text-xs text-slate-400 mt-1">Style: {profile.name}</p>
          <p className="text-xs text-slate-400 mt-1">
            Language: {snapshot ? languageLabel(resolveLanguage(snapshot.text, settings.languageMode)) : settings.languageMode === 'auto' ? 'Auto' : languageLabel(settings.languageMode)}
          </p>
        </div>
        <button type="button" onClick={toggleMonitoring} disabled={!bridge}
          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold disabled:opacity-50">
          {enabled ? 'Stop monitoring' : 'Enable monitoring'}
        </button>
      </header>
      <p className="text-xs text-slate-300 mt-4 leading-relaxed">
        When enabled, Cadence reads the focused supported text field. Password fields are excluded.
        Suggestions stay local; applying a change replaces the field value and may remove formatting.
        Change the style and personal rules in the studio.
      </p>
      <p role="status" className="text-xs text-slate-400 mt-4">
        {!bridge ? 'Open this panel from the Windows companion.' : status}
      </p>
      {snapshot && (
        <div className="space-y-2 mt-4">
          {suggestions.length === 0 && (
            <p className="text-sm text-slate-300">
              {resolveLanguage(snapshot.text, settings.languageMode) === 'unknown'
                ? 'Language undetermined. Choose English or German in the studio.'
                : 'No local suggestions found.'}
            </p>
          )}
          {suggestions.map((suggestion) => (
            <section key={suggestion.id} className="rounded-lg border border-slate-700 bg-slate-800 p-3">
              <p className="text-xs uppercase text-slate-400">{suggestion.category}</p>
              <p className="text-sm mt-1 break-words"><span className="line-through text-slate-400">{suggestion.original}</span></p>
              <p className="text-xs text-slate-300 mt-1">{suggestion.reason}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {suggestion.replacements.map((replacement, index) => (
                  <button key={index} type="button" disabled={pending}
                    onClick={() => apply(suggestion, replacement)}
                    className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                    {replacement || 'Remove'}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
