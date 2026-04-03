import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { GameMode, UserSettings } from '../types';
import { getSettings, saveSettings, clearAllScores } from '../utils/storage';

const MODE_OPTIONS: { value: GameMode; label: string }[] = [
  { value: 'ko_to_en', label: 'Korean → English' },
  { value: 'en_to_ko', label: 'English → Korean' },
  { value: 'listening', label: 'Listening' },
];

const COUNT_OPTIONS = [10, 20, 30, 50, Infinity];

const RATE_OPTIONS: { value: number; label: string }[] = [
  { value: 0.75, label: 'Slow' },
  { value: 1.0, label: 'Normal' },
  { value: 1.25, label: 'Fast' },
];

function countLabel(n: number): string {
  return n === Infinity ? 'All' : String(n);
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(() => getSettings());
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => loadVoices());

  // Voices load asynchronously; re-read when the list changes
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handler = () => setVoices(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', handler);
    // In case voices were already populated before the listener was added
    setVoices(window.speechSynthesis.getVoices());
    return () => window.speechSynthesis.removeEventListener('voiceschanged', handler);
  }, []);

  // Korean voices first, then everything else — lets extension voices surface easily
  const sortedVoices = [
    ...voices.filter(v => v.lang.startsWith('ko')),
    ...voices.filter(v => !v.lang.startsWith('ko')),
  ];

  function update<K extends keyof UserSettings>(key: K, value: UserSettings[K]) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    saveSettings(next);
  }

  function handleClearScores() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAllScores();
    setConfirmClear(false);
    setCleared(true);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <Link
            to="/"
            className="text-sm text-gray-500 hover:text-gray-700 mb-4 inline-flex items-center gap-1"
          >
            ← Back
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 mt-1">Preferences are saved automatically</p>
        </div>

        <div className="space-y-5">

          {/* Default mode */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Default Mode</h2>
            <p className="text-sm text-gray-500 mb-4">Pre-selected when you open the vocab setup</p>
            <div className="flex flex-wrap gap-2">
              {MODE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => update('defaultMode', value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    settings.defaultMode === value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Default question count */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Default Question Count</h2>
            <p className="text-sm text-gray-500 mb-4">Starting value on the setup screen</p>
            <div className="flex flex-wrap gap-2">
              {COUNT_OPTIONS.map(n => (
                <button
                  key={n}
                  onClick={() => update('defaultQuestionCount', n)}
                  className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-colors ${
                    settings.defaultQuestionCount === n
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {countLabel(n)}
                </button>
              ))}
            </div>
          </section>

          {/* Default penalty */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Default Penalty</h2>
                <p className="text-sm text-gray-500 mt-0.5">−25 pts for wrong answers, on by default</p>
              </div>
              <button
                onClick={() => update('defaultPenaltyEnabled', !settings.defaultPenaltyEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  settings.defaultPenaltyEnabled ? 'bg-blue-600' : 'bg-gray-300'
                }`}
                role="switch"
                aria-checked={settings.defaultPenaltyEnabled}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    settings.defaultPenaltyEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Voice */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Korean Voice</h2>
            <p className="text-sm text-gray-500 mb-4">
              Voices from installed browser extensions (e.g. Read Aloud) appear here too
            </p>
            {sortedVoices.length === 0 ? (
              <p className="text-sm text-gray-400">No voices detected yet — try reloading the page.</p>
            ) : (
              <select
                value={settings.voiceName ?? ''}
                onChange={e => update('voiceName', e.target.value || null)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Browser default (ko-KR)</option>
                {sortedVoices.filter(v => v.lang.startsWith('ko')).length > 0 && (
                  <optgroup label="Korean voices">
                    {sortedVoices
                      .filter(v => v.lang.startsWith('ko'))
                      .map(v => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                  </optgroup>
                )}
                {sortedVoices.filter(v => !v.lang.startsWith('ko')).length > 0 && (
                  <optgroup label="Other voices">
                    {sortedVoices
                      .filter(v => !v.lang.startsWith('ko'))
                      .map(v => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
            )}
          </section>

          {/* Speech speed */}
          <section className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Speech Speed</h2>
            <p className="text-sm text-gray-500 mb-4">How fast Korean audio plays during games</p>
            <div className="flex gap-2">
              {RATE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => update('speechRate', value)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    settings.speechRate === value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Danger zone */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-red-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Danger Zone</h2>
            <p className="text-sm text-gray-500 mb-4">These actions cannot be undone</p>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Clear all scores</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Deletes your entire game history and personal bests
                </p>
              </div>
              {cleared ? (
                <span className="text-sm text-gray-400 shrink-0">Cleared</span>
              ) : (
                <button
                  onClick={handleClearScores}
                  className={`shrink-0 text-sm px-4 py-2 rounded-lg transition-colors font-medium ${
                    confirmClear
                      ? 'bg-red-500 text-white hover:bg-red-600'
                      : 'bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                >
                  {confirmClear ? 'Tap again to confirm' : 'Clear scores'}
                </button>
              )}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
