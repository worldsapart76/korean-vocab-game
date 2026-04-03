import type { VocabItem, GameConfig, GameMode } from '../types';

export interface Question {
  vocabItem: VocabItem;
  choices: string[];      // 4 shuffled answer strings
  correctAnswer: string;  // which of the choices is correct
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function answerText(item: VocabItem, mode: GameMode): string {
  return mode === 'en_to_ko' ? item.korean : item.english;
}

export function generateQuestions(allVocab: VocabItem[], config: GameConfig): Question[] {
  // Pool: words belonging to any selected category
  const pool = allVocab.filter(item =>
    item.categoryIds.some(id => config.categoryIds.includes(id))
  );

  const count = Math.min(config.questionCount, pool.length);
  const selected = shuffle(pool).slice(0, count);

  return selected.map(item => {
    const correct = answerText(item, config.mode);

    // Distractors: other items from the pool first, fall back to all vocab
    const distractorSource = pool.filter(v => v.id !== item.id);
    const candidates = shuffle(distractorSource);

    const seen = new Set<string>([correct]);
    const distractors: string[] = [];

    for (const v of candidates) {
      if (distractors.length === 3) break;
      const text = answerText(v, config.mode);
      if (!seen.has(text)) {
        seen.add(text);
        distractors.push(text);
      }
    }

    // Fallback to all vocab if pool was too small
    if (distractors.length < 3) {
      for (const v of shuffle(allVocab)) {
        if (distractors.length === 3) break;
        if (v.id === item.id) continue;
        const text = answerText(v, config.mode);
        if (!seen.has(text)) {
          seen.add(text);
          distractors.push(text);
        }
      }
    }

    return {
      vocabItem: item,
      choices: shuffle([correct, ...distractors]),
      correctAnswer: correct,
    };
  });
}
