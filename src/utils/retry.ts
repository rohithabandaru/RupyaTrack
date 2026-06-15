// src/utils/retry.ts

/**
 * Simple exponential back‑off retry helper.
 * Retries the supplied async function up to `retries` times,
 * waiting `delay` * 2^attempt ms between attempts.
 */
export async function retry<T>(fn: () => Promise<T>, retries = 5, delay = 500): Promise<T> {
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= retries) {
        throw err;
      }
      attempt++;
      const backoff = delay * Math.pow(2, attempt);
      await new Promise<void>(resolve => setTimeout(resolve, backoff));
    }
  }
}
