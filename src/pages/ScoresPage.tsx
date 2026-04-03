import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getScoreHistory, getBestScores, clearAllScores } from '../utils/storage';
import type { ScoreRecord } from '../types';
import categories from '../data/categories.json';

const categoryNameMap: Record<string, string> = Object.fromEntries(
  categories.map((c) => [c.id, c.name])
);

const MODE_LABELS: Record<string, string> = {
  ko_to_en: 'KR → EN',
  en_to_ko: 'EN → KR',
  listening: 'Listening',
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function categoryLabel(ids: string[]): string {
  if (ids.length === 0) return '—';
  if (ids.length === 1) return categoryNameMap[ids[0]] ?? ids[0];
  return `${ids.length} categories`;
}

function grade(accuracy: number): { label: string; color: string } {
  if (accuracy >= 90) return { label: 'A', color: 'text-green-400' };
  if (accuracy >= 70) return { label: 'B', color: 'text-blue-400' };
  if (accuracy >= 50) return { label: 'C', color: 'text-yellow-400' };
  return { label: 'D', color: 'text-red-400' };
}

function HistoryRow({ record }: { record: ScoreRecord }) {
  const total = record.correct + record.wrong;
  const accuracy = total > 0 ? Math.round((record.correct / total) * 100) : 0;
  const g = grade(accuracy);
  return (
    <div className="bg-gray-800 rounded-xl p-4 flex items-center gap-4">
      <div className={`text-2xl font-bold w-8 text-center ${g.color}`}>{g.label}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-semibold text-yellow-400 tabular-nums">
            {record.score.toLocaleString()}
          </span>
          <span className="text-xs text-gray-400">{MODE_LABELS[record.mode] ?? record.mode}</span>
          <span className="text-xs text-gray-500">{categoryLabel(record.categories)}</span>
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {record.correct}/{total} correct · {accuracy}% · {formatDate(record.date)}
          {record.penaltyEnabled && ' · penalty on'}
        </div>
      </div>
    </div>
  );
}

function BestsPanel() {
  const bests = getBestScores();
  const entries = Object.entries(bests).sort(([, a], [, b]) => b - a);

  if (entries.length === 0) {
    return (
      <p className="text-center text-gray-500 py-12">No personal bests yet — play a game!</p>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map(([key, score]) => {
        // key: "vocab|ko_to_en|cat1,cat2|20|penalty_on"
        const parts = key.split('|');
        const [gameId, mode, catsStr, countStr, penaltyStr] = parts;
        const catIds = catsStr ? catsStr.split(',') : [];
        const count = countStr === 'Infinity' ? 'All' : countStr;
        const penaltyOn = penaltyStr === 'penalty_on';
        return (
          <div key={key} className="bg-gray-800 rounded-xl p-4 flex items-center gap-4">
            <div className="text-2xl font-bold text-yellow-400 w-20 text-right tabular-nums shrink-0">
              {score.toLocaleString()}
            </div>
            <div className="flex-1 min-w-0 text-sm">
              <div className="font-medium capitalize">
                {gameId} · {MODE_LABELS[mode] ?? mode} · {count} Qs
                {penaltyOn && ' · penalty'}
              </div>
              <div className="text-xs text-gray-400 truncate mt-0.5">
                {categoryLabel(catIds)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ScoresPage() {
  const [tab, setTab] = useState<'history' | 'bests'>('history');
  const [history, setHistory] = useState<ScoreRecord[]>(() => getScoreHistory());
  const [confirmClear, setConfirmClear] = useState(false);

  function handleClear() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAllScores();
    setHistory([]);
    setConfirmClear(false);
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center px-4 py-10">
      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="text-gray-400 hover:text-white text-sm transition-colors">
            ← Home
          </Link>
          <h1 className="text-xl font-bold">Scores</h1>
          <button
            onClick={handleClear}
            className={`text-xs transition-colors ${
              confirmClear
                ? 'text-red-400 hover:text-red-300 font-semibold'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {confirmClear ? 'Tap again to confirm' : 'Clear all'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-800 rounded-xl p-1 mb-6">
          {(['history', 'bests'] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setConfirmClear(false); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t === 'history' ? 'Recent Games' : 'Personal Bests'}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === 'history' ? (
          history.length === 0 ? (
            <p className="text-center text-gray-500 py-12">No games played yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((r, i) => <HistoryRow key={i} record={r} />)}
            </div>
          )
        ) : (
          <BestsPanel />
        )}

      </div>
    </div>
  );
}
