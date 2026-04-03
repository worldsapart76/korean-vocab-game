// ─── Vocabulary ──────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
}

export interface VocabItem {
  id: string;
  categoryIds: string[];
  korean: string;
  english: string;
  /** Path relative to /public, e.g. "/images/school.png" — optional */
  image?: string;
}

// ─── Game configuration (passed via router state) ────────────────────────────

export type GameMode = 'ko_to_en' | 'en_to_ko' | 'listening';
export type PromptType = 'text' | 'image' | 'text_image' | 'audio';

export interface GameConfig {
  categoryIds: string[];
  mode: GameMode;
  promptType: PromptType;
  questionCount: number;
  penaltyEnabled: boolean;
}

// ─── Scoring & history ───────────────────────────────────────────────────────

export interface ScoreRecord {
  date: string; // ISO 8601
  gameId: string; // e.g. "vocab", "numbers"
  mode: GameMode;
  categories: string[];
  questionCount: number;
  correct: number;
  wrong: number;
  score: number;
  avgTimeMs: number;
  penaltyEnabled: boolean;
}

/**
 * Key format: "{gameId}|{mode}|{categoryIds_sorted}|{questionCount}|{penalty}"
 * e.g. "vocab|ko_to_en|ch1_l2|20|penalty_on"
 */
export type BestScoreKey = string;

export interface StoredData {
  scoreHistory: ScoreRecord[];
  bestScores: Record<BestScoreKey, number>;
}

// ─── User settings ────────────────────────────────────────────────────────────

export interface UserSettings {
  defaultMode: GameMode;
  defaultQuestionCount: number; // Infinity = "All"
  defaultPenaltyEnabled: boolean;
  speechRate: number; // 0.75 | 1.0 | 1.25
  voiceName: string | null; // null = browser default for ko-KR
}
