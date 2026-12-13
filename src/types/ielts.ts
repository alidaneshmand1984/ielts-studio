export type ExamType = 'academic' | 'general';

export type AccentPreference = 'en-GB' | 'en-US';

export type AIProvider = 'offline' | 'gemini' | 'openai';

export type CEFRLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type SpeakingPart = 'sprint' | 'part1' | 'part2' | 'part3' | 'full_mock';

export type WritingTaskType = 'academic_task1' | 'general_task1' | 'task2';

export type WritingAnnotationCategory =
  | 'grammar'
  | 'vocabulary'
  | 'cohesion'
  | 'spelling'
  | 'register'
  | 'task';

export type SentenceQuality = 'strong' | 'improve' | 'attention';

export interface CriterionScore {
  key: string;
  label: string;
  shortLabel: string;
  band: number;
  summary: string;
  tips: string[];
}

export interface WritingAnnotation {
  id: string;
  start: number;
  end: number;
  matchedText: string;
  category: WritingAnnotationCategory;
  severity: 'error' | 'suggestion' | 'praise';
  ruleTitle: string;
  /** Shown first in Cambridge Write & Improve self-discovery Hint Mode */
  hint: string;
  /** Revealed when user taps "Reveal Suggestion" or disables Hint Mode */
  suggestion: string;
}

export interface SentenceEvaluation {
  index: number;
  text: string;
  start: number;
  end: number;
  quality: SentenceQuality;
  issueCount: number;
  note: string;
}

export interface VocabularyUpgrade {
  original: string;
  upgrade: string;
  bandLevel: 'Band 7+' | 'Band 8+' | 'Band 9';
  reason: string;
  example: string;
}

export interface WritingEvaluation {
  overallBand: number;
  cefr: CEFRLevel;
  wordCount: number;
  minWords: number;
  meetsWordCount: boolean;
  paragraphCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  academicWordRatio: number;
  lexicalDiversity: number;
  criteria: {
    task: CriterionScore;
    coherence: CriterionScore;
    lexical: CriterionScore;
    grammar: CriterionScore;
  };
  sentences: SentenceEvaluation[];
  annotations: WritingAnnotation[];
  upgrades: VocabularyUpgrade[];
  strengths: string[];
  nextRevisionFocus: string[];
  errorCategoryCounts: Record<string, number>;
  source: AIProvider;
}

export interface WritingDraft {
  draftNumber: number;
  createdAt: string;
  text: string;
  durationSeconds: number;
  evaluation: WritingEvaluation;
}

export interface WritingSession {
  id: string;
  promptId: string;
  promptTitle: string;
  taskType: WritingTaskType;
  createdAt: string;
  updatedAt: string;
  drafts: WritingDraft[];
}

export interface FillerWordOccurrence {
  word: string;
  count: number;
  positions: Array<{ start: number; end: number }>;
}

export interface PronunciationItem {
  word: string;
  ipaUK: string;
  ipaUS: string;
  syllableStress: string;
  tip: string;
  difficulty: 'moderate' | 'high';
}

export interface SpeakingEvaluation {
  overallBand: number;
  cefr: CEFRLevel;
  wordCount: number;
  durationSeconds: number;
  wpm: number;
  paceRating: 'too_slow' | 'ideal' | 'too_fast';
  fillerTotal: number;
  fillerRatePerMin: number;
  fillerBreakdown: FillerWordOccurrence[];
  estimatedPauses: number;
  lexicalDiversity: number;
  idiomaticHits: string[];
  academicHits: string[];
  criteria: {
    fluency: CriterionScore;
    lexical: CriterionScore;
    grammar: CriterionScore;
    pronunciation: CriterionScore;
  };
  pronunciationSpotter: PronunciationItem[];
  upgrades: VocabularyUpgrade[];
  strengths: string[];
  actionPlan: string[];
  errorCategoryCounts: Record<string, number>;
  source: AIProvider;
}

export interface SpeakingAttempt {
  id: string;
  promptId: string;
  promptTitle: string;
  mode: SpeakingPart;
  createdAt: string;
  transcript: string;
  notes?: string;
  audioUri?: string;
  durationSeconds: number;
  evaluation: SpeakingEvaluation;
}

export interface Task1ChartDataset {
  chartType: 'bar' | 'line';
  title: string;
  subtitle: string;
  unit: string;
  labels: string[];
  series: Array<{
    name: string;
    color: string;
    values: number[];
  }>;
}

export interface ModelAnswerComparison {
  band7: {
    band: number;
    text: string;
    whyScore: string[];
  };
  band85: {
    band: number;
    text: string;
    whyScore: string[];
    highlightPhrases: string[];
  };
}

export interface WritingPrompt {
  id: string;
  title: string;
  taskType: WritingTaskType;
  category: string;
  difficulty: 'Band 6.0–7.0' | 'Band 7.0–8.0' | 'Band 8.0+';
  recommendedMinutes: number;
  minWords: number;
  instruction: string;
  chartData?: Task1ChartDataset;
  keyChecklist: string[];
  usefulPhrases: string[];
  sampleDraft: string;
  models: ModelAnswerComparison;
}

export interface SpeakingPrompt {
  id: string;
  title: string;
  theme: string;
  mode: SpeakingPart;
  difficulty: 'Band 6.0–7.0' | 'Band 7.0–8.0' | 'Band 8.0+';
  targetSeconds: number;
  prepSeconds?: number;
  question: string;
  cueCardBullets?: string[];
  followUpQuestions?: string[];
  part1Questions?: string[];
  part3Questions?: string[];
  targetVocabulary: string[];
  sampleTranscript: string;
  models: ModelAnswerComparison;
}

export interface WordOfTheDay {
  id: string;
  word: string;
  partOfSpeech: string;
  ipaUK: string;
  ipaUS: string;
  bandTag: string;
  definition: string;
  collocations: string[];
  speakingExample: string;
  writingExample: string;
}

export interface RoadmapDay {
  day: number;
  phase: 'Foundation & Diagnostics' | 'Precision & Range' | 'Exam Mastery';
  title: string;
  skill: 'speaking' | 'writing' | 'both';
  durationMinutes: number;
  description: string;
  linkedPromptId: string;
}

export interface UserProfile {
  name: string;
  examType: ExamType;
  targetBand: number;
  examDateISO: string;
  accent: AccentPreference;
  darkMode: boolean;
  selfDiscoveryHintMode: boolean;
  aiProvider: AIProvider;
}

export interface AppStateData {
  profile: UserProfile;
  speakingAttempts: SpeakingAttempt[];
  writingSessions: WritingSession[];
  completedRoadmapDays: number[];
  bookmarkedWordIds: string[];
  streakDays: number;
  lastPracticeDateISO: string | null;
}

export interface CriterionAverage {
  key: string;
  label: string;
  shortLabel: string;
  skill: 'speaking' | 'writing';
  average: number;
}

export interface TrendPoint {
  id: string;
  label: string;
  dateISO: string;
  skill: 'speaking' | 'writing';
  band: number;
}

export interface ErrorFrequencyItem {
  category: string;
  label: string;
  count: number;
  skill: 'speaking' | 'writing' | 'both';
  advice: string;
}

export interface ProgressAnalytics {
  overallBand: number;
  speakingBand: number;
  writingBand: number;
  totalSessions: number;
  totalWordsWritten: number;
  totalSpeakingMinutes: number;
  bandGapToTarget: number;
  readinessPercent: number;
  trend: TrendPoint[];
  criteriaBreakdown: CriterionAverage[];
  weakestCriterion: CriterionAverage | null;
  strongestCriterion: CriterionAverage | null;
  topErrors: ErrorFrequencyItem[];
}
