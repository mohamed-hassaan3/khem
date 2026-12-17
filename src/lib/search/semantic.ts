/**
 * The semantic half of the engine — query embedding and vector similarity.
 *
 * SERVER ONLY — `import "server-only"` below is the guard. This module reads
 * `AI_GATEWAY_API_KEY` and must never reach a Client Component.
 *
 * Two rules govern everything here:
 *
 * 1. **It fails soft, always.** No key, no network, a provider error, a
 *    timeout — every path returns `null` and the caller falls back to the
 *    lexical ranking. A visitor must never see a search break because an AI
 *    provider had a bad minute.
 *
 * 2. **Every cache miss costs money.** The LRU below, the rate limit in the
 *    route handler, and the query-length cap in `text.ts` are all the same
 *    concern: this is a public endpoint in front of a metered API.
 *
 * Ranking used to live here too, as a brute-force loop over a generated index.
 * It is now `order by embedding <=> query_embedding` against an HNSW index
 * inside `hybrid_search_products()`. Embedding the *query* stayed: it is the one
 * part that cannot happen in Postgres.
 */

import "server-only";

import { embed } from "ai";

import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  EMBEDDING_VERSION,
  EMBED_TIMEOUT_MS,
  QUERY_EMBEDDING_OPTIONS,
} from "./config";
import { embeddingModel, hasEmbeddingCredentials } from "./embed";
import { fold } from "./text";

/**
 * Query-embedding cache, keyed by model + version + folded query.
 *
 * Search traffic is extremely repetitive — the same handful of terms, plus every
 * prefix a visitor types on the way to them. A `Map` preserves insertion order,
 * so evicting the oldest key is a `keys().next()` away.
 *
 * Per-instance and lost on redeploy, which is fine for a cache and stated here
 * so nobody mistakes it for shared state. The VPS runs a single Node process
 * (`deploy/ecosystem.config.cjs`), so there is exactly one of these.
 */
const CACHE_LIMIT = 200;
const cache = new Map<string, number[]>();

/** Whether the "provider unavailable" warning has already been logged. */
let hasWarned = false;

function warnOnce(message: string, error?: unknown): void {
  if (hasWarned) return;
  hasWarned = true;
  // One line per process, not one per keystroke.
  console.warn(`[search] ${message} Falling back to lexical search.`, error ?? "");
}

/**
 * Embedding failures, summarised (launch audit, B2).
 *
 * `warnOnce` logs the first failure of a process and nothing after, which hid
 * the production pattern — about half of uncached queries timing out or being
 * refused by the gateway — behind a single line from the morning's deploy.
 * This logs at most one line per window, with how many failed since the last
 * one and the last error's kind. Never the query, never a header or key.
 */
const FAILURE_LOG_WINDOW_MS = 10 * 60 * 1000;
let failuresSinceLog = 0;
let lastFailureLogAt = 0;

function noteEmbeddingFailure(error: unknown): void {
  failuresSinceLog += 1;
  const now = Date.now();
  if (now - lastFailureLogAt < FAILURE_LOG_WINDOW_MS) return;

  const name = error instanceof Error ? error.name : typeof error;
  const status =
    typeof error === "object" && error !== null && "statusCode" in error
      ? ` status ${String((error as { statusCode?: unknown }).statusCode)}`
      : "";
  const detail = error instanceof Error ? error.message.slice(0, 160) : "";
  console.warn(
    `[search] ${failuresSinceLog} query embedding(s) failed in the last ${Math.round(
      (now - (lastFailureLogAt || now)) / 60000,
    )} min — last: ${name}${status} ${detail}. Lexical results served.`,
  );
  failuresSinceLog = 0;
  lastFailureLogAt = now;
}

/**
 * Embed a search query, or return `null` when the semantic layer is unavailable.
 *
 * The abort signal is a product decision as much as a technical one: the lexical
 * results are already in hand by the time this is awaited, so waiting longer
 * than {@link EMBED_TIMEOUT_MS} would trade a working search for a slow one.
 */
export async function embedQuery(query: string): Promise<number[] | null> {
  if (!hasEmbeddingCredentials()) {
    warnOnce("No AI_GATEWAY_API_KEY.");
    return null;
  }

  const key = `${EMBEDDING_VERSION}:${EMBEDDING_MODEL}:${fold(query)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  try {
    const { embedding } = await embed({
      model: embeddingModel(),
      value: query,
      abortSignal: AbortSignal.timeout(EMBED_TIMEOUT_MS),
      // A retry storm behind a 2.5s deadline just burns the budget.
      maxRetries: 1,
      providerOptions: QUERY_EMBEDDING_OPTIONS,
    });

    if (embedding.length !== EMBEDDING_DIMENSIONS) {
      warnOnce(
        `Embedding model returned ${embedding.length} dimensions, expected ${EMBEDDING_DIMENSIONS}.`,
      );
      return null;
    }

    if (cache.size >= CACHE_LIMIT) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
    cache.set(key, embedding);

    return embedding;
  } catch (error) {
    noteEmbeddingFailure(error);
    return null;
  }
}
