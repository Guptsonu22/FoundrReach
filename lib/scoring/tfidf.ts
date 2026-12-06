const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "he",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "was",
  "were",
  "will",
  "with",
  "who",
  "into",
  "via",
  "their",
  "this",
  "also",
  "using",
  "built",
  "building",
  "build",
  "company",
  "startup",
  "india",
  "indian",
  "team",
  "want",
  "join",
  "work",
  "working",
  "career",
  "goals",
  "looking",
  "seeking",
  "role",
  "roles",
  "passionate",
  "experienced",
  "early",
  "stage",
  "startup",
  "startups",
]);

const TOKEN_SYNONYMS: Record<string, string> = {
  nextjs: "next.js",
  "next": "next.js",
  reactjs: "react",
  postgres: "postgresql",
  pg: "postgresql",
  ts: "typescript",
  js: "javascript",
  nodejs: "node.js",
  genai: "generative ai",
  llms: "llm",
  apis: "api",
  ml: "machine learning",
  ai: "artificial intelligence",
  k8s: "kubernetes",
  saas: "saas",
  fintech: "fintech",
  edtech: "edtech",
  healthtech: "healthtech",
  spacetech: "spacetech",
  cleantech: "cleantech",
  devtools: "developer tools",
  "dev tools": "developer tools",
  bengaluru: "bengaluru",
  bangalore: "bengaluru",
  gurgaon: "delhi ncr",
  gurugram: "delhi ncr",
  noida: "delhi ncr",
  delhi: "delhi ncr",
};

export function normalizePhrase(value: string): string {
  const lower = value.toLowerCase().trim().replace(/\s+/g, " ");
  return TOKEN_SYNONYMS[lower] ?? lower;
}

export function tokenizeText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9.+/#-]+/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));

  return normalized.map((token) => TOKEN_SYNONYMS[token] ?? token);
}

export function cosineSimilarityVectors(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  const raw = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.max(0, Math.min(1, raw));
}

export interface TfidfIndex {
  vocabulary: Map<string, number>;
  idf: number[];
}

export function buildTfidfIndex(documents: string[]): TfidfIndex {
  const vocabulary = new Map<string, number>();
  const docFreq = new Map<string, number>();

  for (const doc of documents) {
    const uniqueTokens = new Set(tokenizeText(doc));
    for (const token of uniqueTokens) {
      if (!vocabulary.has(token)) {
        vocabulary.set(token, vocabulary.size);
      }
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }

  const totalDocs = Math.max(1, documents.length);
  const idf = new Array<number>(vocabulary.size).fill(1);
  for (const [token, idx] of vocabulary.entries()) {
    const df = docFreq.get(token) ?? 0;
    idf[idx] = Math.log((totalDocs + 1) / (df + 1)) + 1;
  }

  return { vocabulary, idf };
}

export function vectorizeTfidf(text: string, index: TfidfIndex): number[] {
  const tokens = tokenizeText(text);
  const vec = new Array<number>(index.vocabulary.size).fill(0);
  if (tokens.length === 0 || index.vocabulary.size === 0) return vec;

  const counts = new Map<number, number>();
  for (const token of tokens) {
    const idx = index.vocabulary.get(token);
    if (idx !== undefined) {
      counts.set(idx, (counts.get(idx) ?? 0) + 1);
    }
  }

  for (const [idx, count] of counts.entries()) {
    const tf = count / tokens.length;
    vec[idx] = tf * index.idf[idx];
  }

  return vec;
}

export function computeTfidfSimilarities(queryText: string, corpusDocs: string[]): number[] {
  const index = buildTfidfIndex([queryText, ...corpusDocs]);
  const queryVec = vectorizeTfidf(queryText, index);
  return corpusDocs.map((doc) => {
    const docVec = vectorizeTfidf(doc, index);
    return cosineSimilarityVectors(queryVec, docVec);
  });
}
