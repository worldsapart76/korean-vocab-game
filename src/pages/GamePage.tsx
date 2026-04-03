import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { GameConfig, VocabItem } from '../types';
import { generateQuestions, type Question } from '../utils/questionGenerator';
import { useSpeech } from '../hooks/useSpeech';
import { getSettings } from '../utils/storage';
import vocabularyData from '../data/vocabulary.json';

const allVocab = vocabularyData as VocabItem[];

interface AnswerResult {
  correct: boolean;
  timeMs: number;
  pointsEarned: number;
}

type Phase = 'question' | 'feedback' | 'done';

export default function GamePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const config = (location.state as { config: GameConfig } | null)?.config;

  const [speechRate] = useState(() => getSettings().speechRate);
  const [voiceName] = useState(() => getSettings().voiceName);
  const { speak, cancel } = useSpeech(speechRate, voiceName);

  // Redirect if arrived without config
  useEffect(() => {
    if (!config) navigate('/games/vocab/setup', { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [questions] = useState<Question[]>(() =>
    config ? generateQuestions(allVocab, config) : []
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // Use refs so navigate effect always has fresh values
  const scoreRef = useRef(0);
  const resultsRef = useRef<AnswerResult[]>([]);
  const startTimeRef = useRef(Date.now());

  const question: Question | undefined = questions[currentIndex];

  // ── Speak prompt on each new question ───────────────────────────────────────
  useEffect(() => {
    if (!question || phase !== 'question' || !config) return;
    startTimeRef.current = Date.now();

    if (config.mode === 'ko_to_en' || config.mode === 'listening') {
      const t = setTimeout(() => speak(question.vocabItem.korean), 300);
      return () => clearTimeout(t);
    }
  // currentIndex is the meaningful dep — re-runs on each new question
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, phase]);

  // ── Auto-advance after feedback delay ───────────────────────────────────────
  useEffect(() => {
    if (phase !== 'feedback') return;
    const t = setTimeout(() => {
      if (currentIndex + 1 >= questions.length) {
        setPhase('done');
      } else {
        setCurrentIndex(i => i + 1);
        setSelectedAnswer(null);
        setPhase('question');
      }
    }, 1300);
    return () => clearTimeout(t);
  }, [phase, currentIndex, questions.length]);

  // ── Navigate to results when all questions answered ──────────────────────────
  useEffect(() => {
    if (phase !== 'done') return;
    const results = resultsRef.current;
    const correct = results.filter(r => r.correct).length;
    const wrong = results.filter(r => !r.correct).length;
    const avgTimeMs = results.reduce((sum, r) => sum + r.timeMs, 0) / (results.length || 1);

    navigate('/games/vocab/results', {
      replace: true,
      state: { config, score: scoreRef.current, correct, wrong, avgTimeMs },
    });
  // Only trigger when phase becomes 'done'
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!config || !question) return null;

  const handleAnswer = (choice: string) => {
    if (phase !== 'question') return;

    const timeMs = Date.now() - startTimeRef.current;
    const correct = choice === question.correctAnswer;
    const timeBonus = correct ? Math.max(0, 50 - (timeMs / 10000) * 50) : 0;
    const penalty = !correct && config.penaltyEnabled ? -25 : 0;
    const pointsEarned = Math.round((correct ? 100 : 0) + timeBonus + penalty);

    scoreRef.current += pointsEarned;
    resultsRef.current.push({ correct, timeMs, pointsEarned });

    setSelectedAnswer(choice);
    setScore(prev => prev + pointsEarned);
    setPhase('feedback');

    if (!correct) {
      setTimeout(() => speak(question.vocabItem.korean), 400);
    }
  };

  // ── Choice button style ──────────────────────────────────────────────────────
  const choiceClass = (choice: string) => {
    const base = 'w-full px-5 py-4 rounded-xl text-left font-medium transition-all border-2 ';
    if (phase === 'question') {
      return base + 'bg-white border-gray-200 text-gray-800 hover:border-blue-400 hover:bg-blue-50 cursor-pointer';
    }
    if (choice === question.correctAnswer) {
      return base + 'bg-green-500 border-green-600 text-white';
    }
    if (choice === selectedAnswer) {
      return base + 'bg-red-500 border-red-600 text-white';
    }
    return base + 'bg-white border-gray-100 text-gray-300';
  };

  const progress = ((currentIndex + (phase === 'feedback' ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">

      {/* Progress bar */}
      <div className="h-1 bg-gray-700">
        <div
          className="h-full bg-blue-500 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <button
          onClick={() => { cancel(); navigate('/games/vocab/setup'); }}
          className="text-gray-400 hover:text-white text-sm transition-colors"
        >
          ✕ Quit
        </button>
        <span className="text-gray-400 text-sm">
          {currentIndex + 1} / {questions.length}
        </span>
        <span className="font-bold text-yellow-400 tabular-nums">
          {score.toLocaleString()} pts
        </span>
      </div>

      {/* Question area */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">

          {/* Prompt */}
          <div className="text-center mb-10 min-h-[6rem] flex flex-col items-center justify-center">
            {config.mode === 'listening' ? (
              <>
                <button
                  onClick={() => speak(question.vocabItem.korean)}
                  className="inline-flex items-center gap-2 px-7 py-4 bg-blue-600 hover:bg-blue-700 rounded-2xl text-xl font-bold transition-colors"
                >
                  🔊 Tap to replay
                </button>
                {phase === 'feedback' && (
                  <div className="mt-5 text-3xl font-bold text-gray-200">
                    {question.vocabItem.korean}
                  </div>
                )}
              </>
            ) : config.mode === 'ko_to_en' ? (
              <>
                <div className="text-5xl font-bold mb-3 leading-tight">
                  {question.vocabItem.korean}
                </div>
                <button
                  onClick={() => speak(question.vocabItem.korean)}
                  className="text-gray-500 hover:text-blue-400 text-sm transition-colors"
                >
                  🔊 Listen again
                </button>
              </>
            ) : (
              <div className="text-4xl font-semibold text-gray-100 leading-snug">
                {question.vocabItem.english}
              </div>
            )}
          </div>

          {/* Choices */}
          <div className="grid grid-cols-1 gap-3">
            {question.choices.map((choice, i) => (
              <button
                key={i}
                onClick={() => handleAnswer(choice)}
                disabled={phase !== 'question'}
                className={choiceClass(choice)}
              >
                <span className="flex items-center gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-sm font-bold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {choice}
                </span>
              </button>
            ))}
          </div>

          {/* Feedback line */}
          {phase === 'feedback' && selectedAnswer && (
            <div
              className={`mt-5 text-center font-semibold text-lg ${
                selectedAnswer === question.correctAnswer ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {selectedAnswer === question.correctAnswer
                ? '✓ Correct!'
                : `✗ The answer was: ${question.correctAnswer}`}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
