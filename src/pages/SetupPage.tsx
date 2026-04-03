import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameConfig, GameMode } from '../types';
import type { Category, VocabItem } from '../types';
import { getSettings } from '../utils/storage';
import categoriesData from '../data/categories.json';
import vocabularyData from '../data/vocabulary.json';

const categories = categoriesData as Category[];
const allVocab = vocabularyData as VocabItem[];

const MODE_OPTIONS: { value: GameMode; label: string; description: string }[] = [
  { value: 'ko_to_en', label: 'Korean → English', description: 'See Korean, pick the English meaning' },
  { value: 'en_to_ko', label: 'English → Korean', description: 'See English, pick the Korean word' },
  { value: 'listening', label: 'Listening', description: 'Hear Korean audio, pick the answer' },
];

const COUNT_OPTIONS = [10, 20, 30, 50];

export default function SetupPage() {
  const navigate = useNavigate();
  const [selectedCats, setSelectedCats] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<GameMode>(() => getSettings().defaultMode);
  const [questionCount, setQuestionCount] = useState<number>(() => getSettings().defaultQuestionCount);
  const [penaltyEnabled, setPenaltyEnabled] = useState(() => getSettings().defaultPenaltyEnabled);

  const poolSize = useMemo(() => {
    if (selectedCats.size === 0) return 0;
    return allVocab.filter(item =>
      item.categoryIds.some(id => selectedCats.has(id))
    ).length;
  }, [selectedCats]);

  const effectiveCount = questionCount === Infinity ? poolSize : Math.min(questionCount, poolSize);
  const canStart = poolSize >= 4;

  const toggleCat = (id: string) => {
    setSelectedCats(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const allSelected = selectedCats.size === categories.length;
  const toggleAll = () => {
    setSelectedCats(allSelected ? new Set() : new Set(categories.map(c => c.id)));
  };

  const handleStart = () => {
    if (!canStart) return;
    const config: GameConfig = {
      categoryIds: [...selectedCats],
      mode,
      promptType: mode === 'listening' ? 'audio' : 'text',
      questionCount: effectiveCount,
      penaltyEnabled,
    };
    navigate('/games/vocab/play', { state: { config } });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/')}
            className="text-sm text-gray-500 hover:text-gray-700 mb-4 inline-flex items-center gap-1"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Vocabulary Practice</h1>
          <p className="text-gray-500 mt-1">Configure your session</p>
        </div>

        <div className="space-y-5">

          {/* Categories */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">Categories</h2>
              <button
                onClick={toggleAll}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {allSelected ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {categories.map(cat => (
                <label
                  key={cat.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedCats.has(cat.id)}
                    onChange={() => toggleCat(cat.id)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm text-gray-700">{cat.name}</span>
                </label>
              ))}
            </div>
            {selectedCats.size > 0 && (
              <p className="text-sm text-gray-400 mt-3 pt-3 border-t border-gray-100">
                {poolSize} words available
              </p>
            )}
          </section>

          {/* Mode */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Mode</h2>
            <div className="space-y-2">
              {MODE_OPTIONS.map(({ value, label, description }) => (
                <label
                  key={value}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                    mode === value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-medium text-gray-800">{label}</div>
                    <div className="text-sm text-gray-500">{description}</div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Question count */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Number of Questions</h2>
            <div className="flex flex-wrap gap-2">
              {COUNT_OPTIONS.map(n => (
                <button
                  key={n}
                  onClick={() => setQuestionCount(n)}
                  className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-colors ${
                    questionCount === n
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setQuestionCount(Infinity)}
                className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-colors ${
                  questionCount === Infinity
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All
              </button>
            </div>
            {selectedCats.size > 0 && (
              <p className="text-sm text-gray-400 mt-3">
                {effectiveCount} questions will be asked
              </p>
            )}
          </section>

          {/* Penalty toggle */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Wrong Answer Penalty</h2>
                <p className="text-sm text-gray-500 mt-0.5">−25 pts for incorrect answers</p>
              </div>
              <button
                onClick={() => setPenaltyEnabled(p => !p)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  penaltyEnabled ? 'bg-blue-600' : 'bg-gray-300'
                }`}
                role="switch"
                aria-checked={penaltyEnabled}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    penaltyEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Start button */}
          <button
            onClick={handleStart}
            disabled={!canStart}
            className="w-full py-4 rounded-xl font-bold text-lg transition-colors bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {selectedCats.size === 0
              ? 'Select at least one category'
              : poolSize < 4
              ? `Not enough words (${poolSize} found, need at least 4)`
              : `Start — ${effectiveCount} questions`}
          </button>

        </div>
      </div>
    </div>
  );
}
