import type { ScoreRecord, StoredData, BestScoreKey, UserSettings } from '../types';

const STORAGE_KEY = 'kvg_data';
const MAX_HISTORY = 50;

function load(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as StoredData;
  } catch {
    // corrupted data — start fresh
  }
  return { scoreHistory: [], bestScores: {} };
}

function save(data: StoredData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function buildBestScoreKey(record: Pick<ScoreRecord, 'gameId' | 'mode' | 'categories' | 'questionCount' | 'penaltyEnabled'>): BestScoreKey {
  const cats = [...record.categories].sort().join(',');
  const penalty = record.penaltyEnabled ? 'penalty_on' : 'penalty_off';
  return `${record.gameId}|${record.mode}|${cats}|${record.questionCount}|${penalty}`;
}

export function saveScore(record: ScoreRecord): { isNewBest: boolean } {
  const data = load();

  // Prepend to history, cap at MAX_HISTORY
  data.scoreHistory = [record, ...data.scoreHistory].slice(0, MAX_HISTORY);

  // Check personal best
  const key = buildBestScoreKey(record);
  const prev = data.bestScores[key] ?? 0;
  const isNewBest = record.score > prev;
  if (isNewBest) {
    data.bestScores[key] = record.score;
  }

  save(data);
  return { isNewBest };
}

export function getScoreHistory(): ScoreRecord[] {
  return load().scoreHistory;
}

export function getBestScores(): Record<BestScoreKey, number> {
  return load().bestScores;
}

export function clearAllScores(): void {
  save({ scoreHistory: [], bestScores: {} });
}

// ─── User settings ────────────────────────────────────────────────────────────

const SETTINGS_KEY = 'kvg_settings';

const DEFAULT_SETTINGS: UserSettings = {
  defaultMode: 'ko_to_en',
  defaultQuestionCount: 20,
  defaultPenaltyEnabled: false,
  speechRate: 1.0,
  voiceName: null,
};

export function getSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    // corrupted — return defaults
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
