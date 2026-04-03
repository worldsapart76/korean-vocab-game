# Korean Practice — CLAUDE.md

## Project Overview

A multi-game Korean language learning site. Frontend-only static site (no backend, no user accounts). Designed to be deployed to Vercel/Netlify and shared via URL — classmates just visit the link, no setup required.

**The owner is the only person who manages vocabulary.** Classmates are read-only users.

---

## Tech Stack

- **React 19 + Vite 8 + TypeScript**
- **Tailwind CSS v3** for all styling
- **React Router v6** for navigation (`/games/:gameId/...` pattern)
- **Web Speech API** for Korean TTS (`lang: "ko-KR"`) — no external API
- **localStorage** for score persistence (no backend)
- **tsx** for running Node scripts (CSV import)

---

## Architecture

Frontend-only. All data is static JSON bundled at build time. Scores are stored in the browser via localStorage.

### Key source files

| File | Purpose |
|---|---|
| `src/types.ts` | All shared TypeScript types — start here |
| `src/utils/storage.ts` | localStorage read/write (scores, best scores) |
| `src/utils/questionGenerator.ts` | MCQ generation logic (to be built in M2) |
| `src/hooks/useSpeech.ts` | TTS hook wrapping Web Speech API (to be built in M3) |
| `src/data/vocabulary.json` | **Generated — do not edit by hand** |
| `src/data/categories.json` | **Generated — do not edit by hand** |
| `scripts/importVocab.ts` | CSV → JSON conversion script |
| `vocab-source/` | Drop CSV files here for bulk import |

### Routing structure

```
/                          Home (game hub)
/games/vocab/setup         Practice setup (category, mode, options)
/games/vocab/play          Game page
/games/vocab/results       Results page
/scores                    Score history & personal bests
/settings                  User preferences
/manage                    Vocab admin — upload CSV, download updated JSON
```

New games follow the same `/games/:gameId/...` pattern. Scores in localStorage are namespaced by `gameId`.

---

## Data Model

### VocabItem
```ts
{ id, categoryIds, korean, english, image? }
```
Words can belong to multiple categories. Images are optional and relative to `/public`.

### Score storage key format
```
"{gameId}|{mode}|{categoryIds_sorted}|{questionCount}|{penalty_on|penalty_off}"
```
Example: `"vocab|ko_to_en|classroom_expressions,weather|20|penalty_on"`

---

## Vocabulary / CSV Pipeline

**CSV is the source of truth — never edit vocabulary.json or categories.json by hand.**

### Mode 1 — Bulk script import
- Column order: `Category, Korean, English` (header row required; order is auto-detected)
- Drop file(s) into `vocab-source/`
- Run: `npm run import-vocab`
- Regenerates both JSON files; word IDs use format `word_NNNN`

### Mode 2 — In-app upload (to be built in M1 Mode 2)
- CSV columns: `Korean, English` only
- User uploads at `/manage`, assigns a category via the UI
- App produces a downloadable updated `vocabulary.json`
- Owner replaces the file, pushes to git → auto-redeploys

---

## Game Modes & Scoring (Vocab game)

| Mode | Prompt | Answer |
|---|---|---|
| `ko_to_en` | Korean text/image/audio | English (4 choices) |
| `en_to_ko` | English text | Korean (4 choices) |
| `listening` | Audio only (Korean hidden) | Korean or English (4 choices) |

**Scoring:**
- 100 pts for correct answer
- Time bonus: up to +50 pts, decaying linearly over 10 seconds
- Optional penalty: -25 pts for wrong answer
- 4 multiple-choice options; distractors drawn from the same selected categories

---

## Planned Games (later phases)

| Phase | Game | Notes |
|---|---|---|
| 2 | Numbers | Sino-Korean & native Korean, configurable range, no CSV needed |
| 3 | K-pop Lyrics | Fill-in-the-blank from lyric lines; extended CSV format |
| 4 | Store/Price | Say total cost in Korean (₩); builds on Phase 2 number logic |

---

## Development Commands

```bash
npm run dev            # Start dev server
npm run build          # TypeScript check + production build
npm run import-vocab   # Convert vocab-source/*.csv → src/data/*.json
```

Node.js 22+ required. Install via nvm if needed:
```bash
export NVM_DIR="$HOME/.nvm" && \. "$NVM_DIR/nvm.sh"
```

---

## Session Notes

### Milestone 1 — Project Scaffold & Data Foundation (2026-03-29)

**Completed:**
- Initialized React + Vite + TypeScript project
- Installed and configured Tailwind CSS v3, React Router v6, tsx
- Created full folder structure: `src/{components,pages,data,hooks,utils}`, `scripts/`, `vocab-source/`, `public/images/`
- Wrote `src/types.ts` — all shared types (Category, VocabItem, GameConfig, ScoreRecord, etc.)
- Wrote `src/utils/storage.ts` — typed localStorage helpers for score history and best scores
- Wrote `scripts/importVocab.ts` — Mode 1 CSV import script; auto-detects column order, handles BOM and quoted fields; word IDs are `word_NNNN`
- Ran import on `vocab-source/starter.csv` (user-supplied): **399 words, 18 categories** generated into `src/data/`
- Set up React Router with stub pages for all 7 routes; `App.tsx` replaces Vite boilerplate
- Home page built as a game hub with cards for all 4 planned games (Numbers/Lyrics/Store are disabled placeholders)
- Wrote `README.md` documenting both CSV modes and local dev setup
- Production build passes clean (no warnings or errors)

**Known gap from this milestone:** Mode 2 in-app CSV upload (at `/manage`) is a stub — will be built after the core game loop is stable.

### Milestone 5 — Settings Page (2026-03-30)

**Completed:**
- Added `UserSettings` interface to `src/types.ts` (defaultMode, defaultQuestionCount, defaultPenaltyEnabled, speechRate)
- Added `getSettings` / `saveSettings` to `src/utils/storage.ts`; stored under `kvg_settings` key; merges with defaults on read so new fields are backwards-compatible
- Updated `useSpeech` hook to accept a `rate` parameter (defaults to 1.0); wired into `SpeechSynthesisUtterance.rate`
- `SetupPage` now reads user's saved defaults as initial state for mode, question count, and penalty toggle
- `GamePage` reads `speechRate` from settings and passes it to `useSpeech` (captured at mount; stable for the session)
- Built `src/pages/SettingsPage.tsx` — four sections: Default Mode (button group), Default Question Count (button group), Default Penalty (toggle), Speech Speed (Slow 0.75 / Normal 1.0 / Fast 1.25); all auto-save on change with no Save button
- Danger Zone section: Clear all scores with two-tap confirm; shows "Cleared" confirmation after action
- Production build passes clean

### Milestone 2 — Game Loop (2026-03-29)

**Completed:**
- Wrote `src/utils/questionGenerator.ts` — shuffles pool, picks N words, builds 4 MCQ choices (deduped distractors, fallback to full vocab if pool is small)
- Wrote `src/hooks/useSpeech.ts` — wraps Web Speech API (`ko-KR`); exposes `speak`, `cancel`, `speaking`, `supported`
- Built `src/pages/SetupPage.tsx` — category checkboxes (Select all/Deselect all), mode radio (ko_to_en / en_to_ko / listening), question count buttons (10/20/30/50/All), penalty toggle; shows live pool size; disables Start if < 4 words available
- Built `src/pages/GamePage.tsx` — renders prompt per mode (Korean text + listen button / English text / audio tap-to-replay), 4 lettered MCQ buttons, green/red feedback highlight, 1.3 s auto-advance, score accumulates with time bonus (up to +50 over 10 s) and optional −25 penalty, navigates to results with full stats
- Built `src/pages/ResultsPage.tsx` — displays score, correct/wrong/accuracy stats, avg response time, grade label; saves `ScoreRecord` to localStorage on first mount; Play Again (same config) / Change Settings / Home buttons
- Production build passes clean

**Design notes:**
- `GamePage` uses refs (`scoreRef`, `resultsRef`) for accumulation to avoid stale-closure issues in the navigate effect
- `questionCount: Infinity` used as sentinel for "All" mode; stored score record uses `correct + wrong` as actual count
- Listening mode auto-plays audio on each question; ko_to_en also auto-plays with a 300 ms delay

### Milestone 3 — ScoresPage (2026-03-29)

**Completed:**
- Built `src/pages/ScoresPage.tsx` — two-tab layout: Recent Games (history) and Personal Bests
- Recent Games tab: shows last 50 games with letter grade, score, mode, category label, correct/total, accuracy, timestamp, penalty flag
- Personal Bests tab: sorted by score descending; parses the stored key to show game/mode/count/penalty/categories
- "Clear all" button with two-tap confirmation to prevent accidental wipe
- Production build passes clean

### Milestone 4 — Manage Vocab (Mode 2 in-app upload) (2026-03-30)

**Completed:**
- Built `src/pages/ManageVocabPage.tsx` — full 3-step wizard: Upload → Preview → Download
- Step 1: Drag-and-drop or click-to-browse CSV upload; validates .csv extension and header row
- Step 2: Shows parsed word preview (up to 8 rows + overflow count); category assignment via radio (existing dropdown or new name); new category name shows generated slug live, warns on slug collision (words added to existing category)
- Step 3: Triggers browser download of updated `vocabulary.json` (and `categories.json` if new category added); shows copy-to-src/push-to-git next-steps instructions
- CSV parser: BOM stripping, quoted fields, auto-detects Korean/English column order (case-insensitive header)
- New word IDs continue sequentially from the last existing `word_NNNN` in the bundled vocab
- Production build passes clean

**Design notes:**
- All logic runs entirely in the browser — no server, no state stored outside this page
- `download()` helper uses `URL.createObjectURL` → synthetic anchor click → `revokeObjectURL`
- `slugConflict` flag detects when a "new" category name resolves to an existing ID and warns the user instead of silently duplicating
