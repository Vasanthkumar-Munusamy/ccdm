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

      // Transient edge/proxy 404 can occasionally occur while backend is booting; confirm once
      if (res.status === 404) {
        if (!retried404 && attempt < maxRetries) {
          retried404 = true;
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return res;
      }

      // Retry on 5xx / 429 during server startup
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
