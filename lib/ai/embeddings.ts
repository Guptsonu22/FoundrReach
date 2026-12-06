import { cosineSimilarityVectors } from "@/lib/scoring/tfidf";

export type FeatureExtractionOutput = {
  data: Float32Array | number[];
  dims: number[];
};

export type FeatureExtractionPipeline = (
  texts: string | string[],
  options?: { pooling?: "mean" | "cls" | "none"; normalize?: boolean }
) => Promise<FeatureExtractionOutput>;

interface EmbeddingState {
  extractorPromise: Promise<FeatureExtractionPipeline | null> | null;
  failed: boolean;
  lastError: string | null;
  documentCache: Map<string, number[]>;
  cacheHits: number;
  cacheMisses: number;
}

const MAX_EMBEDDING_CACHE_SIZE = 500;
const BATCH_CHUNK_SIZE = 16;

const globalForEmbeddings = globalThis as typeof globalThis & {
  __foundrReachEmbeddings?: EmbeddingState;
};

function getState(): EmbeddingState {
  if (!globalForEmbeddings.__foundrReachEmbeddings) {
    globalForEmbeddings.__foundrReachEmbeddings = {
      extractorPromise: null,
      failed: false,
      lastError: null,
      documentCache: new Map<string, number[]>(),
      cacheHits: 0,
      cacheMisses: 0,
    };
  }
  return globalForEmbeddings.__foundrReachEmbeddings;
}

function getActiveModelName(): string {
  return process.env.FOUNDRREACH_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2";
}

function buildCacheKey(text: string): string {
  return `${getActiveModelName()}::${text}`;
}

function setCachedVector(text: string, vector: number[]): void {
  const state = getState();
  const key = buildCacheKey(text);
  if (state.documentCache.has(key)) {
    state.documentCache.delete(key);
  } else if (state.documentCache.size >= MAX_EMBEDDING_CACHE_SIZE) {
    const oldestKey = state.documentCache.keys().next().value;
    if (oldestKey !== undefined) {
      state.documentCache.delete(oldestKey);
    }
  }
  state.documentCache.set(key, vector);
}

function getCachedVector(text: string): number[] | undefined {
  const state = getState();
  return state.documentCache.get(buildCacheKey(text));
}

function isLocalEmbeddingsEnabled(): boolean {
  if (typeof window !== "undefined") return false;
  if (process.env.FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS === "false") return false;
  // On Vercel serverless functions, onnxruntime-node is excluded to stay under 250 MB;
  // use deterministic TF-IDF fallback unless explicitly opted in.
  if (
    process.env.VERCEL === "1" &&
    process.env.FOUNDRREACH_FORCE_SERVERLESS_EMBEDDINGS !== "true"
  ) {
    return false;
  }
  return true;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function getExtractor(timeoutMs: number): Promise<FeatureExtractionPipeline | null> {
  if (!isLocalEmbeddingsEnabled()) return null;
  const state = getState();
  if (state.failed) return null;

  if (!state.extractorPromise) {
    state.extractorPromise = (async () => {
      try {
        const modelName = getActiveModelName();
        const transformers = await import("@huggingface/transformers");
        const pipe = await withTimeout(
          transformers.pipeline("feature-extraction", modelName, {
            dtype: "q8",
          }),
          timeoutMs,
          "Transformers.js model load"
        );
        return pipe as unknown as FeatureExtractionPipeline;
      } catch (err) {
        state.failed = true;
        state.lastError = err instanceof Error ? err.message : String(err);
        return null;
      }
    })();
  }

  return state.extractorPromise;
}

function extractVectorsFromBatchOutput(
  output: FeatureExtractionOutput,
  expectedCount: number
): number[][] {
  const raw = Array.from(output.data);
  if (raw.length === 0 || expectedCount <= 0) return [];
  if (expectedCount === 1) {
    return [raw];
  }
  const hiddenDim =
    output.dims.length >= 2 && output.dims[0] === expectedCount
      ? output.dims[output.dims.length - 1]
      : Math.floor(raw.length / expectedCount);
  if (!hiddenDim || raw.length < hiddenDim * expectedCount) return [];

  const vectors: number[][] = [];
  for (let i = 0; i < expectedCount; i += 1) {
    vectors.push(raw.slice(i * hiddenDim, (i + 1) * hiddenDim));
  }
  return vectors;
}

export async function embedSingleText(
  text: string,
  options?: { enabled?: boolean; timeoutMs?: number }
): Promise<number[] | null> {
  if (options?.enabled === false || !isLocalEmbeddingsEnabled()) {
    return null;
  }

  const trimmed = text.trim();
  if (!trimmed) return null;

  const state = getState();
  const cached = getCachedVector(trimmed);
  if (cached) {
    state.cacheHits += 1;
    return cached;
  }
  state.cacheMisses += 1;

  const timeoutMs =
    options?.timeoutMs ?? Number(process.env.FOUNDRREACH_EMBEDDING_TIMEOUT_MS || "8000");
  const extractor = await getExtractor(timeoutMs);
  if (!extractor) return null;

  try {
    const output = await withTimeout(
      extractor(trimmed, { pooling: "mean", normalize: true }),
      timeoutMs,
      "Transformers.js inference"
    );
    const vec = Array.from(output.data);
    if (vec.length > 0) {
      setCachedVector(trimmed, vec);
      return vec;
    }
    return null;
  } catch (err) {
    state.failed = true;
    state.lastError = err instanceof Error ? err.message : String(err);
    return null;
  }
}

export async function embedTextsBatch(
  texts: string[],
  options?: {
    enabled?: boolean;
    timeoutMs?: number;
    extractor?: FeatureExtractionPipeline;
  }
): Promise<(number[] | null)[] | null> {
  if (options?.enabled === false || (!options?.extractor && !isLocalEmbeddingsEnabled())) {
    return null;
  }

  const state = getState();
  const trimmedTexts = texts.map((t) => t.trim());
  const results: (number[] | null)[] = new Array(trimmedTexts.length).fill(null);
  const missingIndices: number[] = [];

  for (let i = 0; i < trimmedTexts.length; i += 1) {
    const txt = trimmedTexts[i];
    if (!txt) continue;
    const cached = getCachedVector(txt);
    if (cached) {
      state.cacheHits += 1;
      results[i] = cached;
    } else {
      state.cacheMisses += 1;
      missingIndices.push(i);
    }
  }

  if (missingIndices.length === 0) {
    return results;
  }

  const timeoutMs =
    options?.timeoutMs ?? Number(process.env.FOUNDRREACH_EMBEDDING_TIMEOUT_MS || "8000");
  const extractor = options?.extractor ?? (await getExtractor(timeoutMs));
  if (!extractor) return null;

  try {
    for (let start = 0; start < missingIndices.length; start += BATCH_CHUNK_SIZE) {
      const chunkIndices = missingIndices.slice(start, start + BATCH_CHUNK_SIZE);
      const chunkTexts = chunkIndices.map((idx) => trimmedTexts[idx]);
      const inputArg = chunkTexts.length === 1 ? chunkTexts[0] : chunkTexts;
      const output = await withTimeout(
        extractor(inputArg, { pooling: "mean", normalize: true }),
        timeoutMs,
        "Transformers.js batch inference"
      );
      const vectors = extractVectorsFromBatchOutput(output, chunkTexts.length);
      if (vectors.length !== chunkTexts.length) {
        return null;
      }
      for (let j = 0; j < chunkIndices.length; j += 1) {
        const idx = chunkIndices[j];
        const vec = vectors[j];
        if (!vec || vec.length === 0) return null;
        setCachedVector(trimmedTexts[idx], vec);
        results[idx] = vec;
      }
    }
    return results;
  } catch (err) {
    state.failed = true;
    state.lastError = err instanceof Error ? err.message : String(err);
    return null;
  }
}

export async function computeTransformerSimilarities(
  queryText: string,
  corpusDocs: string[],
  options?: {
    enabled?: boolean;
    timeoutMs?: number;
    extractor?: FeatureExtractionPipeline;
  }
): Promise<{ similarities: number[]; engineUsed: "all-MiniLM-L6-v2" } | null> {
  if (!queryText.trim() || corpusDocs.length === 0) {
    return null;
  }
  const allVectors = await embedTextsBatch([queryText, ...corpusDocs], options);
  if (!allVectors || !allVectors[0]) {
    return null;
  }

  const queryVec = allVectors[0];
  const similarities: number[] = [];
  for (let i = 1; i < allVectors.length; i += 1) {
    const docVec = allVectors[i];
    similarities.push(docVec ? cosineSimilarityVectors(queryVec, docVec) : 0);
  }

  return { similarities, engineUsed: "all-MiniLM-L6-v2" };
}

export function resetEmbeddingEngineState(): void {
  globalForEmbeddings.__foundrReachEmbeddings = {
    extractorPromise: null,
    failed: false,
    lastError: null,
    documentCache: new Map<string, number[]>(),
    cacheHits: 0,
    cacheMisses: 0,
  };
}

export function getEmbeddingEngineStatus(): {
  enabled: boolean;
  failed: boolean;
  lastError: string | null;
  cachedVectors: number;
  cacheHits: number;
  cacheMisses: number;
} {
  const state = getState();
  return {
    enabled: isLocalEmbeddingsEnabled(),
    failed: state.failed,
    lastError: state.lastError,
    cachedVectors: state.documentCache.size,
    cacheHits: state.cacheHits,
    cacheMisses: state.cacheMisses,
  };
}
