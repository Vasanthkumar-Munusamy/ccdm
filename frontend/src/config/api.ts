export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://ccdm-dea0.onrender.com";

let warmedUp = false;

/**
 * Fires a single lightweight background ping to wake the Render backend
 * as soon as any page opens, reducing wait time when navigating to Q&A/Articles.
 */
export function warmUpBackend(): void {
  if (warmedUp || typeof window === "undefined") return;
  warmedUp = true;
  fetch(`${API_BASE_URL}/api/health`, { method: "GET", cache: "no-store" }).catch(() => {
    warmedUp = false;
  });
}

/**
 * Fetches a backend endpoint with automatic retries for Render Free Tier cold starts
 * (network timeouts, 502/503/504 wake-up errors, and 1 confirmation retry on 404).
 */
export async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  maxRetries = 5,
  baseDelayMs = 2000
): Promise<Response> {
  let retried404 = false;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);

      if (res.ok) {
        return res;
      }

      if (res.status === 404) {
        if (!retried404 && attempt < maxRetries) {
          retried404 = true;
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return res;
      }

      if ((res.status >= 500 || res.status === 429) && attempt < maxRetries) {
        const waitMs = Math.min(baseDelayMs * Math.pow(1.4, attempt), 8000);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      return res;
    } catch (err) {
      if (attempt >= maxRetries) {
        throw err;
      }
      const waitMs = Math.min(baseDelayMs * Math.pow(1.4, attempt), 8000);
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }

  return fetch(url, options);
}

/**
 * Fetches public read endpoints via Vercel Edge CDN (`/api/fast/...`) for instant loads,
 * automatically falling back to Render with retries if needed.
 * In Admin mode (`bypassCache = true`), skips CDN cache and fetches fresh data directly.
 */
export async function fastFetch(
  apiPath: string,
  bypassCache = false
): Promise<Response> {
  const cleanPath = apiPath.replace(/^\/+/, "");

  if (!bypassCache && typeof window !== "undefined") {
    try {
      const fastRes = await fetch(`/api/fast/${cleanPath}`, {
        signal: AbortSignal.timeout(12000),
      });
      if (fastRes.ok || fastRes.status === 404) {
        if (fastRes.ok) return fastRes;
        // Double-check 404 directly once in case edge cache saw an old 404
      }
    } catch {
      // Fall through to direct backend fetchWithRetry
    }
  }

  return fetchWithRetry(`${API_BASE_URL}/api/${cleanPath}`, {
    cache: bypassCache ? "no-store" : "default",
  });
}

/**
 * Browser stale-while-revalidate localStorage cache helpers.
 */
export function readCache<T>(key: string, maxAgeMs = 86400000): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: T };
    if (!parsed || typeof parsed.ts !== "number") return null;
    if (Date.now() - parsed.ts > maxAgeMs) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearCacheKeys(...keys: string[]): void {
  if (typeof window === "undefined") return;
  try {
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

/**
 * Silently prefetches a Q&A or Article detail into localStorage cache
 * so clicking "Next Question" or opening a card feels instantaneous.
 */
export function prefetchDetail(
  type: "qa" | "common-qa" | "christian-qa" | "articles",
  id: number | string
): void {
  if (typeof window === "undefined") return;
  const cacheKey = `ccdm_cache_${type}_${id}`;
  if (readCache(cacheKey, 600000)) return;
  fastFetch(`${type}/${id}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data) writeCache(cacheKey, data);
    })
    .catch(() => {});
}

/**
 * Sorts Q&A items in natural numeric ascending order by leading question number
 * (e.g. "001) ...", "2) ...", "035) ..."), falling back to database ID ascending.
 */
export function sortQAsAscending<T extends { id: number; question: string }>(
  items: T[]
): T[] {
  const getLeadingNumber = (question: string): number => {
    const plain = (question || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|\u00A0/g, " ")
      .trim();
    const match = plain.match(/^(\d+)/);
    return match ? parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
  };

  return [...items].sort((a, b) => {
    const numA = getLeadingNumber(a.question);
    const numB = getLeadingNumber(b.question);
    if (numA !== numB) return numA - numB;
    return a.id - b.id;
  });
}
