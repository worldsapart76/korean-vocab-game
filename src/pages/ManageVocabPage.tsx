import { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import existingVocab from '../data/vocabulary.json';
import existingCategories from '../data/categories.json';
import type { VocabItem, Category } from '../types';

// ─── CSV parsing ─────────────────────────────────────────────────────────────

interface ParsedRow {
  korean: string;
  english: string;
}

function parseCsv(text: string): ParsedRow[] | string {
  // Strip BOM
  const raw = text.replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length < 2) return 'CSV must have a header row and at least one data row.';

  // Parse a single CSV line respecting quoted fields
  const splitLine = (line: string): string[] => {
    const cols: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        cols.push(cur.trim()); cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  };

  const header = splitLine(lines[0]).map(h => h.toLowerCase());
  const koIdx = header.indexOf('korean');
  const enIdx = header.indexOf('english');
  if (koIdx === -1 || enIdx === -1) {
    return 'Header row must contain "Korean" and "English" columns (case-insensitive).';
  }

  const rows: ParsedRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const korean = cols[koIdx] ?? '';
    const english = cols[enIdx] ?? '';
    if (korean && english) rows.push({ korean, english });
  }
  if (rows.length === 0) return 'No valid data rows found.';
  return rows;
}

// ─── Category slug ────────────────────────────────────────────────────────────

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

// ─── Component ───────────────────────────────────────────────────────────────

type Step = 'upload' | 'preview' | 'download';

export default function ManageVocabPage() {
  const [step, setStep] = useState<Step>('upload');
  const [dragOver, setDragOver] = useState(false);
  const [parseError, setParseError] = useState('');
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [categoryChoice, setCategoryChoice] = useState<'existing' | 'new'>('existing');
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    (existingCategories as Category[])[0]?.id ?? ''
  );
  const [newCategoryName, setNewCategoryName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv')) {
      setParseError('Please upload a .csv file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const result = parseCsv(text);
      if (typeof result === 'string') {
        setParseError(result);
      } else {
        setParseError('');
        setRows(result);
        setStep('preview');
      }
    };
    reader.readAsText(file, 'utf-8');
  }, []);

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  // ── Generate and trigger downloads ──────────────────────────────────────────

  const handleGenerate = () => {
    const categories = existingCategories as Category[];
    const vocab = existingVocab as VocabItem[];

    // Resolve category
    let categoryId: string;
    let updatedCategories = categories;
    if (categoryChoice === 'new') {
      const name = newCategoryName.trim();
      if (!name) return;
      categoryId = toSlug(name);
      // Only add if not already present
      if (!categories.find(c => c.id === categoryId)) {
        updatedCategories = [...categories, { id: categoryId, name }];
      }
    } else {
      categoryId = selectedCategoryId;
    }

    // Assign sequential IDs continuing from last existing
    const lastNum = vocab.reduce((max, w) => {
      const m = w.id.match(/^word_(\d+)$/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);

    const newWords: VocabItem[] = rows.map((r, i) => ({
      id: `word_${String(lastNum + 1 + i).padStart(4, '0')}`,
      categoryIds: [categoryId],
      korean: r.korean,
      english: r.english,
    }));

    const updatedVocab = [...vocab, ...newWords];

    download('vocabulary.json', JSON.stringify(updatedVocab, null, 2));
    if (categoryChoice === 'new') {
      download('categories.json', JSON.stringify(updatedCategories, null, 2));
    }

    setStep('download');
  };

  const reset = () => {
    setStep('upload');
    setRows([]);
    setParseError('');
    setNewCategoryName('');
    setCategoryChoice('existing');
    setSelectedCategoryId((existingCategories as Category[])[0]?.id ?? '');
  };

  const newSlug = toSlug(newCategoryName);
  const slugConflict =
    categoryChoice === 'new' &&
    newCategoryName.trim() !== '' &&
    (existingCategories as Category[]).some(c => c.id === newSlug);
  const canGenerate =
    rows.length > 0 &&
    (categoryChoice === 'existing'
      ? !!selectedCategoryId
      : newCategoryName.trim().length > 0);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Manage Vocabulary</h1>
            <p className="text-gray-400 text-sm mt-1">Add words from a 2-column CSV (Korean, English)</p>
          </div>
          <Link to="/" className="text-sm text-indigo-400 hover:text-indigo-300">← Home</Link>
        </div>

        {/* Step indicator */}
        <div className="flex gap-4 text-sm">
          {(['upload', 'preview', 'download'] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              {i > 0 && <span className="text-gray-600">›</span>}
              <span className={step === s ? 'text-indigo-400 font-semibold' : step > s ? 'text-green-500' : 'text-gray-600'}>
                {i + 1}. {s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
            </div>
          ))}
        </div>

        {/* ── Step 1: Upload ── */}
        {step === 'upload' && (
          <div className="space-y-4">
            <div
              className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
                dragOver ? 'border-indigo-400 bg-indigo-950/30' : 'border-gray-700 hover:border-gray-500'
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <div className="text-4xl mb-3">📂</div>
              <p className="text-gray-300 font-medium">Drop a CSV file here, or click to browse</p>
              <p className="text-gray-500 text-sm mt-1">Columns: Korean, English (header row required)</p>
            </div>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={onFileInput} />
            {parseError && (
              <div className="bg-red-900/40 border border-red-700 rounded-lg px-4 py-3 text-red-300 text-sm">
                {parseError}
              </div>
            )}
            <div className="bg-gray-800/50 rounded-lg px-4 py-3 text-sm text-gray-400">
              <strong className="text-gray-300">Expected CSV format:</strong>
              <pre className="mt-1 text-xs font-mono text-gray-400">
{`Korean,English
안녕하세요,Hello
감사합니다,Thank you`}
              </pre>
            </div>
          </div>
        )}

        {/* ── Step 2: Preview & category ── */}
        {step === 'preview' && (
          <div className="space-y-5">
            {/* Word preview */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-gray-200">
                  {rows.length} word{rows.length !== 1 ? 's' : ''} parsed
                </h2>
                <button onClick={reset} className="text-xs text-gray-500 hover:text-gray-300">
                  ← Upload different file
                </button>
              </div>
              <div className="rounded-lg overflow-hidden border border-gray-700">
                <table className="w-full text-sm">
                  <thead className="bg-gray-800 text-gray-400">
                    <tr>
                      <th className="text-left px-4 py-2 w-8">#</th>
                      <th className="text-left px-4 py-2">Korean</th>
                      <th className="text-left px-4 py-2">English</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {rows.slice(0, 8).map((r, i) => (
                      <tr key={i} className="bg-gray-900/50">
                        <td className="px-4 py-2 text-gray-600">{i + 1}</td>
                        <td className="px-4 py-2 text-gray-100">{r.korean}</td>
                        <td className="px-4 py-2 text-gray-300">{r.english}</td>
                      </tr>
                    ))}
                    {rows.length > 8 && (
                      <tr className="bg-gray-900/30">
                        <td colSpan={3} className="px-4 py-2 text-center text-gray-500 text-xs">
                          … and {rows.length - 8} more
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Category assignment */}
            <div className="bg-gray-800/60 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-gray-200">Assign category</h2>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="catChoice"
                    checked={categoryChoice === 'existing'}
                    onChange={() => setCategoryChoice('existing')}
                    className="accent-indigo-500"
                  />
                  <span className="text-sm text-gray-300">Existing category</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="catChoice"
                    checked={categoryChoice === 'new'}
                    onChange={() => setCategoryChoice('new')}
                    className="accent-indigo-500"
                  />
                  <span className="text-sm text-gray-300">New category</span>
                </label>
              </div>

              {categoryChoice === 'existing' ? (
                <select
                  value={selectedCategoryId}
                  onChange={e => setSelectedCategoryId(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {(existingCategories as Category[]).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              ) : (
                <div className="space-y-1">
                  <input
                    type="text"
                    placeholder="e.g. Lesson 6 Vocabulary"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-500"
                  />
                  {newCategoryName.trim() && (
                    <p className={`text-xs px-1 ${slugConflict ? 'text-yellow-400' : 'text-gray-500'}`}>
                      ID: <code>{newSlug}</code>
                      {slugConflict && ' — matches an existing category; words will be added to it'}
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="w-full py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Generate updated JSON files
            </button>
          </div>
        )}

        {/* ── Step 3: Download ── */}
        {step === 'download' && (
          <div className="space-y-5">
            <div className="bg-green-900/30 border border-green-700 rounded-xl px-5 py-4">
              <p className="text-green-300 font-semibold mb-1">Files downloaded</p>
              <p className="text-green-400 text-sm">
                <code>vocabulary.json</code>
                {categoryChoice === 'new' && <> and <code>categories.json</code></>}
                {' '}downloaded to your browser's default download folder.
              </p>
            </div>

            <div className="bg-gray-800/60 rounded-xl p-5 space-y-2 text-sm text-gray-400">
              <p className="text-gray-300 font-semibold">Next steps</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Copy the downloaded file(s) to <code>src/data/</code> in the project.</li>
                <li>Run <code>npm run build</code> to verify.</li>
                <li>Push to git — Vercel/Netlify will auto-redeploy.</li>
              </ol>
            </div>

            <div className="flex gap-3">
              <button
                onClick={reset}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-gray-700 hover:bg-gray-600 text-gray-200 transition-colors"
              >
                Add more words
              </button>
              <Link
                to="/"
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white text-center transition-colors"
              >
                Done → Home
              </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ─── Utility: trigger browser download ───────────────────────────────────────

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
