import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Best-effort in-memory fixed-window limiter.
 * On serverless platforms each instance keeps its own counters, so this is a
 * brake against casual abuse and brute force, not a hard global quota.
 */
export function createRateLimiter(opts: { windowMs: number; max: number; name: string }) {
  const buckets = new Map<string, Bucket>();

  const sweep = (now: number) => {
    if (buckets.size < 5000) return;
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size > 20000) buckets.clear();
  };

  /** Returns true when the request is allowed (and counts it). */
  function hit(key: string): boolean {
    const now = Date.now();
    sweep(now);
    const b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return true;
    }
    b.count += 1;
    return b.count <= opts.max;
  }

  function isBlocked(key: string): boolean {
    const b = buckets.get(key);
    return Boolean(b && b.resetAt > Date.now() && b.count >= opts.max);
  }

  function middleware(req: Request, res: Response, next: NextFunction) {
    if (!hit(`${opts.name}:${clientKey(req)}`)) {
      res.setHeader('Retry-After', String(Math.ceil(opts.windowMs / 1000)));
      res.status(429).json({ error: 'Too many requests. Please slow down and try again shortly.' });
      return;
    }
    next();
  }

  return { hit, isBlocked, middleware };
}

export function clientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}
