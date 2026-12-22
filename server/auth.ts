import crypto from 'node:crypto';
import type { RoleCode } from '../src/types/index.ts';
import { getSessionSecret } from './env.ts';

const SCRYPT_KEY_LEN = 64;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface SessionRecord {
  sessionId: string;
  userId: string;
  role: RoleCode;
  expiresAt: number;
}

// CSPRNG opaque in-memory sessions signed with SESSION_SECRET (never stored in browser localStorage)
const activeSessions = new Map<string, SessionRecord>();

function signSessionId(sessionId: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(sessionId)
    .digest('base64url');
}

function parseAndVerifyToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [sessionId, sig] = parts;
  if (!sessionId || !sig) return null;
  const expectedSig = signSessionId(sessionId);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return sessionId;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, SCRYPT_KEY_LEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(plain, salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function createSession(userId: string, role: RoleCode): string {
  const sessionId = crypto.randomBytes(24).toString('base64url');
  activeSessions.set(sessionId, {
    sessionId,
    userId,
    role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return `${sessionId}.${signSessionId(sessionId)}`;
}

export function getSession(token?: string | null): SessionRecord | null {
  const sessionId = parseAndVerifyToken(token);
  if (!sessionId) return null;
  const rec = activeSessions.get(sessionId);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) {
    activeSessions.delete(sessionId);
    return null;
  }
  return rec;
}

export function revokeSession(token?: string | null): void {
  const sessionId = parseAndVerifyToken(token);
  if (sessionId) activeSessions.delete(sessionId);
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (key: string): boolean => {
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || entry.resetAt < now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= maxRequests;
  };
}
