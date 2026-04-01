import { STOPWORDS_ES, SIMILARITY_THRESHOLD } from "../utils/constants.js";

export function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOPWORDS_ES.has(t))
  );
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  const intersection = new Set([...a].filter((x) => b.has(x)));
  const union = new Set([...a, ...b]);
  return intersection.size / union.size;
}

export function calculateSimilarity(textA: string, keywordsB: string[]): number {
  const tokensA = tokenize(textA);
  const tokensB = new Set(keywordsB.map((k) => k.toLowerCase()));
  return jaccardSimilarity(tokensA, tokensB);
}

export function extractKeywords(text: string): string[] {
  return [...tokenize(text)];
}

export function isSimilarEnough(
  query: string,
  existingKeywords: string[],
  threshold = SIMILARITY_THRESHOLD
): boolean {
  return calculateSimilarity(query, existingKeywords) >= threshold;
}
