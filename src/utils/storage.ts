export const STORAGE_KEYS = {
  draft: 'cadence_studio_draft_v1',
  styleId: 'cadence_active_style_v1',
  languageMode: 'cadence_language_mode_v1',
  personalStyle: 'cadence_personal_style_v1',
  customRules: 'cadence_custom_rules_v1',
  ignoredWords: 'cadence_ignored_words_v1',
  simApps: 'cadence_sim_apps_v1',
  appStyles: 'cadence_app_styles_v1',
};

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

export const DEFAULT_CUSTOM_RULES = [{
  id: 'default-synergy',
  avoid: 'synergy',
  prefer: 'collaboration',
  reason: 'Prefer concrete team language over buzzwords.',
  enabled: true,
}];
