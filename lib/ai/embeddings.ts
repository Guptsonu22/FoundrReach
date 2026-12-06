import { cosineSimilarityVectors } from "@/lib/scoring/tfidf";

type FeatureExtractionPipeline = (
  texts: string | string[],
  options?: { pooling?: "mean" | "cls" | "none"; normalize?: boolean }
) => Promise<{ data: Float32Array | number[]; dims: number[] }>;

interface EmbeddingState {
  extractorPromise: Promise<FeatureExtractionPipeline | null> | null;
  failed: boolean;
  lastError: string | null;
  documentCache: Map<string, number[]>;
}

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
    };
  }
  return globalForEmbeddings.__foundrReachEmbeddings;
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
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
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
        const modelName = process.env.FOUNDRREACH_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2";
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
  const cached = state.documentCache.get(trimmed);
  if (cached) return cached;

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
      state.documentCache.set(trimmed, vec);
      return vec;
    }
    return null;
  } catch (err) {
    state.failed = true;
    state.lastError = err instanceof Error ? err.message : String(err);
    return null;
  }
}

export async function computeTransformerSimilarities(
  queryText: string,
  corpusDocs: string[],
  options?: { enabled?: boolean; timeoutMs?: number }
): Promise<{ similarities: number[]; engineUsed: "all-MiniLM-L6-v2" } | null> {
  if (options?.enabled === false || !isLocalEmbeddingsEnabled()) {
    return null;
  }

  const queryVec = await embedSingleText(queryText, options);
  if (!queryVec) return null;

  const similarities: number[] = [];
  for (const doc of corpusDocs) {
    const docVec = await embedSingleText(doc, options);
    if (!docVec) return null;
    similarities.push(cosineSimilarityVectors(queryVec, docVec));
  }

  return { similarities, engineUsed: "all-MiniLM-L6-v2" };
}

export function getEmbeddingEngineStatus(): {
  enabled: boolean;
  failed: boolean;
  lastError: string | null;
  cachedVectors: number;
} {
  const state = getState();
  return {
    enabled: isLocalEmbeddingsEnabled(),
    failed: state.failed,
    lastError: state.lastError,
    cachedVectors: state.documentCache.size,
  };
}
