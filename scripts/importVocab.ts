/**
 * Mode 1 CSV import script
 *
 * Reads all CSV files in vocab-source/ where columns are:
 *   Category, Korean, English
 * (column names are case-insensitive; order is detected by header row)
 *
 * Generates:
 *   src/data/vocabulary.json
 *   src/data/categories.json
 *
 * Usage:
 *   npm run import-vocab
 */

import fs from 'fs';
import path from 'path';

// ─── Types (inlined to avoid TS path complexity in scripts) ──────────────────

interface Category {
  id: string;
  name: string;
}

interface VocabItem {
  id: string;
  categoryIds: string[];
  korean: string;
  english: string;
  image?: string;
}

// ─── CSV parser ───────────────────────────────────────────────────────────────

function parseCSV(content: string): string[][] {
  // Strip BOM
  const text = content.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some(f => f !== '')) rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\r') {
        // skip \r
      } else {
        field += ch;
      }
    }
  }
  // Last field/row
  row.push(field.trim());
  if (row.some(f => f !== '')) rows.push(row);

  return rows;
}

// ─── Slug helper ─────────────────────────────────────────────────────────────

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const ROOT = path.resolve(import.meta.dirname, '..');
const VOCAB_SOURCE = path.join(ROOT, 'vocab-source');
const OUT_DIR = path.join(ROOT, 'src', 'data');

const categoryMap = new Map<string, Category>();
const vocabItems: VocabItem[] = [];
let wordCounter = 1;

const csvFiles = fs
  .readdirSync(VOCAB_SOURCE)
  .filter(f => f.toLowerCase().endsWith('.csv'));

if (csvFiles.length === 0) {
  console.error('No CSV files found in vocab-source/');
  process.exit(1);
}

for (const file of csvFiles) {
  const content = fs.readFileSync(path.join(VOCAB_SOURCE, file), 'utf-8');
  const rows = parseCSV(content);

  if (rows.length < 2) {
    console.warn(`Skipping ${file}: not enough rows`);
    continue;
  }

  // Detect columns from header row (case-insensitive)
  const header = rows[0].map(h => h.toLowerCase());
  const catIdx = header.findIndex(h => h === 'category');
  const korIdx = header.findIndex(h => h === 'korean');
  const engIdx = header.findIndex(h => h === 'english');
  const imgIdx = header.findIndex(h => h === 'image');

  if (catIdx === -1 || korIdx === -1 || engIdx === -1) {
    console.error(`${file}: Missing required columns (Category, Korean, English). Found: ${rows[0].join(', ')}`);
    process.exit(1);
  }

  let imported = 0;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const categoryName = row[catIdx];
    const korean = row[korIdx];
    const english = row[engIdx];
    const image = imgIdx !== -1 ? row[imgIdx] : undefined;

    if (!categoryName || !korean || !english) continue;

    // Ensure category exists
    const catId = toSlug(categoryName);
    if (!categoryMap.has(catId)) {
      categoryMap.set(catId, { id: catId, name: categoryName });
    }

    const wordId = `word_${String(wordCounter++).padStart(4, '0')}`;

    vocabItems.push({
      id: wordId,
      categoryIds: [catId],
      korean,
      english,
      ...(image ? { image } : {}),
    });
    imported++;
  }

  console.log(`  ${file}: ${imported} words imported`);
}

// Write output files
fs.mkdirSync(OUT_DIR, { recursive: true });

const categories = Array.from(categoryMap.values());

fs.writeFileSync(
  path.join(OUT_DIR, 'categories.json'),
  JSON.stringify(categories, null, 2) + '\n',
  'utf-8'
);

fs.writeFileSync(
  path.join(OUT_DIR, 'vocabulary.json'),
  JSON.stringify(vocabItems, null, 2) + '\n',
  'utf-8'
);

console.log(`\nDone: ${categories.length} categories, ${vocabItems.length} words`);
console.log(`  → src/data/categories.json`);
console.log(`  → src/data/vocabulary.json`);
