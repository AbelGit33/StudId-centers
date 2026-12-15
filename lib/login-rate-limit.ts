const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 20;

type AttemptWindow = { count: number; resetAt: number };
const attempts = new Map<string, AttemptWindow>();

export function consumeLoginAttempt(key: string, now = Date.now()) {
  if (attempts.size > 2000) {
    for (const [candidate, window] of attempts) {
      if (window.resetAt <= now) attempts.delete(candidate);
    }
  }

  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
