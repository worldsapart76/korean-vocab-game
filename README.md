# Korean Practice

A multi-game Korean language learning site built with React + Vite + TypeScript + Tailwind CSS.

## Local development

```bash
# Requires Node.js 22+ (install via nvm)
npm install
npm run dev
```

## Adding vocabulary

### Initial bulk import (Mode 1)

Create a CSV with these columns (header row required, order flexible):

```
Category,Korean,English
Classroom Expressions,보세요,Please look
Weather,날씨가 어때요?,How is the weather?
```

Drop the file(s) into `vocab-source/` then run:

```bash
npm run import-vocab
```

This regenerates `src/data/vocabulary.json` and `src/data/categories.json`.

### Ongoing updates via the app (Mode 2)

Go to `/manage` in the app, upload a CSV with just `Korean,English` columns,
assign/create a category, and download the updated `vocabulary.json`.
Replace `src/data/vocabulary.json` in the repo and push — the site auto-redeploys.

## Build & deploy

```bash
npm run build   # outputs to dist/
```

Deploy the `dist/` folder to Vercel or Netlify.
