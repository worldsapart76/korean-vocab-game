import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { GameConfig } from '../types';
import { saveScore } from '../utils/storage';

interface ResultsState {
  config: GameConfig;
  score: number;
  correct: number;
  wrong: number;
  avgTimeMs: number;
}

export default function ResultsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as ResultsState | null;
  const savedRef = useRef(false);

  useEffect(() => {
    if (!state || savedRef.current) return;
    savedRef.current = true;

    const { config, score, correct, wrong, avgTimeMs } = state;
    saveScore({
      date: new Date().toISOString(),
      gameId: 'vocab',
      mode: config.mode,
      categories: [...config.categoryIds].sort(),
      questionCount: correct + wrong,
      correct,
      wrong,
      score,
      avgTimeMs,
      penaltyEnabled: config.penaltyEnabled,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!state) {
    navigate('/', { replace: true });
    return null;
  }

  const { config, score, correct, wrong, avgTimeMs } = state;
  const total = correct + wrong;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const avgTimeSec = (avgTimeMs / 1000).toFixed(1);

  const grade =
    accuracy >= 90 ? { label: 'Excellent!', color: 'text-green-400' } :
    accuracy >= 70 ? { label: 'Good job!', color: 'text-blue-400' } :
    accuracy >= 50 ? { label: 'Keep practising', color: 'text-yellow-400' } :
    { label: 'Keep at it!', color: 'text-red-400' };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">

        {/* Grade + score */}
        <div className="text-center mb-10">
          <div className={`text-2xl font-semibold mb-2 ${grade.color}`}>{grade.label}</div>
          <div className="text-7xl font-bold text-yellow-400 tabular-nums">
            {score.toLocaleString()}
          </div>
          <div className="text-gray-400 mt-1">points</div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-green-400">{correct}</div>
            <div className="text-xs text-gray-400 mt-1">Correct</div>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-red-400">{wrong}</div>
            <div className="text-xs text-gray-400 mt-1">Wrong</div>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-blue-400">{accuracy}%</div>
            <div className="text-xs text-gray-400 mt-1">Accuracy</div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-4 text-center mb-8">
          <div className="text-2xl font-bold tabular-nums">{avgTimeSec}s</div>
          <div className="text-xs text-gray-400 mt-1">Avg response time</div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => navigate('/games/vocab/play', { replace: true, state: { config } })}
            className="w-full py-4 rounded-xl font-bold text-lg bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            Play Again
          </button>
          <button
            onClick={() => navigate('/games/vocab/setup')}
            className="w-full py-4 rounded-xl font-bold text-lg bg-gray-700 hover:bg-gray-600 transition-colors"
          >
            Change Settings
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full py-3 text-gray-400 hover:text-white transition-colors text-sm"
          >
            Home
          </button>
        </div>

      </div>
    </div>
  );
}
