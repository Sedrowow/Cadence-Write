export type StyleId =
  | 'executive'
  | 'conversational'
  | 'academic'
  | 'technical'
  | 'creative'
  | 'personal';

export type SuggestionCategory = 'grammar' | 'clarity' | 'style';

export type SuggestionSource = 'local' | 'custom' | 'ai';

export interface Suggestion {
  id: string;
  start: number;
  end: number;
  original: string;
  replacements: string[];
  category: SuggestionCategory;
  reason: string;
  source: SuggestionSource;
}

export interface WordPreferencePair {
  avoid: string;
  prefer: string;
  reason: string;
}

export interface StyleProfile {
  id: StyleId;
  name: string;
  shortLabel: string;
  description: string;
  cadenceRule: string;
  formality: 'Casual' | 'Balanced' | 'Formal';
  sampleExcerpt: string;
  preferredPairs: WordPreferencePair[];
}

export interface PersonalStyleData {
  voiceTitle: string;
  summary: string;
  formality: 'Casual' | 'Balanced' | 'Formal';
  sampleText: string;
  avgSentenceWords: number;
  contractionRate: number;
  preferredPairs: WordPreferencePair[];
  updatedAt: string;
}

export interface CustomReplacementRule {
  id: string;
  avoid: string;
  prefer: string;
  reason: string;
  enabled: boolean;
}

export interface TextMetrics {
  words: number;
  characters: number;
  sentences: number;
  avgSentenceLength: number;
  readingTimeLabel: string;
  styleAlignment: number;
}

export type SimulatedAppId = 'outlook' | 'teams' | 'wordpad' | 'edge';

export interface SimulatedAppState {
  id: SimulatedAppId;
  title: string;
  windowTitle: string;
  contextLabel: string;
  recommendedStyle: StyleId;
  recipientOrChannel: string;
  subjectOrHeader: string;
  text: string;
}
