/**
 * Busca tolerante a pequenos erros de digitação, por trigramas.
 * Usada como segunda tentativa quando a busca exata não encontra nada.
 */
function trigrams(word: string): Set<string> {
  const padded = `  ${word} `;
  const out = new Set<string>();
  for (let i = 0; i < padded.length - 2; i++) out.add(padded.slice(i, i + 3));
  return out;
}

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const ta = trigrams(a);
  const tb = trigrams(b);
  let common = 0;
  for (const t of ta) if (tb.has(t)) common++;
  return (2 * common) / (ta.size + tb.size);
}

/** Nota de 0 a 1: média, para cada palavra buscada, da melhor semelhança com uma palavra do texto. */
export function fuzzyScore(queryWords: string[], text: string): number {
  const words = text.split(" ").filter(Boolean);
  if (!queryWords.length || !words.length) return 0;
  let total = 0;
  for (const q of queryWords) {
    let best = 0;
    for (const w of words) {
      const s = w.startsWith(q) ? 1 : similarity(q, w);
      if (s > best) best = s;
      if (best === 1) break;
    }
    total += best;
  }
  return total / queryWords.length;
}

export function fuzzyRank<T extends { searchText: string }>(
  items: T[],
  queryWords: string[],
  { threshold = 0.5, limit = 50 } = {},
): T[] {
  return items
    .map((item) => ({ item, score: fuzzyScore(queryWords, item.searchText) }))
    .filter((r) => r.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.item);
}
