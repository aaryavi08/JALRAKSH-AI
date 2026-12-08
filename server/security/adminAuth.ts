import { createHash, timingSafeEqual } from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { MIN_ADMIN_TOKEN_LENGTH, config } from '../config.js';
import { clientKey, createRateLimiter } from './rateLimit.js';

// 10 failed attempts per 15 minutes per client address, then temporarily blocked.
const failedAttempts = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, name: 'admin-fail' });

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function isAdminConfigured(): boolean {
  return config.adminToken.length >= MIN_ADMIN_TOKEN_LENGTH;
}

function extractBearer(req: Request): string {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : '';
}

/** Constant-time comparison of the presented token against ADMIN_TOKEN. */
export function tokenMatches(presented: string): boolean {
  if (!isAdminConfigured() || !presented) return false;
  return timingSafeEqual(digest(presented), digest(config.adminToken));
}

/** True when the request carries a valid admin token (does not count failures). */
export function hasValidAdminToken(req: Request): boolean {
  return tokenMatches(extractBearer(req));
}

/**
 * Express middleware protecting every write / verification / official-boundary endpoint.
 * Fails closed: if ADMIN_TOKEN is missing or too short, admin endpoints are disabled (503).
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isAdminConfigured()) {
    res.status(503).json({
      error: `Admin access is disabled: the server has no ADMIN_TOKEN configured (minimum ${MIN_ADMIN_TOKEN_LENGTH} characters).`,
    });
    return;
  }

  const key = `admin-fail:${clientKey(req)}`;
  if (failedAttempts.isBlocked(key)) {
    res.setHeader('Retry-After', '900');
    res.status(429).json({ error: 'Too many failed admin attempts. Try again in 15 minutes.' });
    return;
  }

  if (!hasValidAdminToken(req)) {
    failedAttempts.hit(key);
    res.setHeader('WWW-Authenticate', 'Bearer realm="JALRAKSH admin"');
    res.status(401).json({ error: 'Admin authorization required. Provide a valid admin token.' });
    return;
  }

  next();
}
