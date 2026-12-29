import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { SignJWT, jwtVerify } from 'jose';
import pino from 'pino';
import {
  evaluateNarsaAccessPolicy,
  evaluateRetentionCompliance,
} from '../packages/contracts/compliance.ts';

export { evaluateNarsaAccessPolicy, evaluateRetentionCompliance };

// ---- Structured Logger with PII Masking (AUD-21) ----
export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-dossier-token"]',
      '*.password',
      '*.email',
      '*.phone',
      '*.whatsapp',
      '*.customerPhone',
      '*.kycDocName',
      '*.handoffPin',
      '*.handoffPinHash',
      '*.contentBase64',
      '*.kycFileBase64',
      '*.base64',
    ],
    censor: '[REDACTED]',
  },
  base: { service: 'blakty-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// ---- Salted Scrypt Password & PIN Hashing (AUD-06, AUD-17) ----
export function hashSecretScrypt(secret: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

export function safeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifySecretScrypt(secret: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashSecretScrypt(secret, salt);
  return safeEqualStr(hash, expectedHash);
}

// ---- Cryptographic Order ID Generator (AUD-20) ----
export function generateOrderId(
  existingIds: Set<string> | string[],
  year: number = new Date().getFullYear(),
  prefix = 'BK'
): string {
  const taken = existingIds instanceof Set ? existingIds : new Set(existingIds);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = `${prefix}-${year}-${crypto.randomInt(1000, 10000)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${prefix}-${year}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

// ---- Authoritative Server-Side KYC Rule (AUD-14) ----
export function computeServerKycRequired(plate: {
  format?: string;
  specialKind?: string;
}): boolean {
  const format = String(plate?.format ?? 'car-front').toLowerCase();
  const regulatedFormats = new Set(['car-front', 'car-rear', 'moto', 'special']);
  if (regulatedFormats.has(format)) {
    return true;
  }
  // Safe default: any unrecognized format also requires human KYC review
  return true;
}

// ---- Single Source of Truth: KYC Retention Days (AUD-10-partial) ----
export interface RetentionConfig {
  days: number;
  source: 'env' | 'todo_legal_dev_unset';
  legalStatus: 'configured' | 'TODO_LEGAL';
}

export function resolveRetentionKycDays(env: NodeJS.ProcessEnv = process.env): RetentionConfig {
  const raw = env.RETENTION_KYC_DAYS?.trim();
  if (raw) {
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 7 || parsed > 365) {
      throw new Error(
        `RETENTION_KYC_DAYS invalide ("${raw}"). Attendu : entier entre 7 et 365.`
      );
    }
    return { days: parsed, source: 'env', legalStatus: 'TODO_LEGAL' };
  }
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'TODO_LEGAL: RETENTION_KYC_DAYS est obligatoire en production (aucune valeur par défaut implicite tant que la durée légale CNDP n’est pas tranchée).'
    );
  }
  return { days: 0, source: 'todo_legal_dev_unset', legalStatus: 'TODO_LEGAL' };
}

// ---- Hardened SSRF Validation with DNS Lookup (AUD-16) ----
function parseIpv4Int(host: string): number | null {
  // Dotted-quad decimal
  if (net.isIPv4(host)) {
    const parts = host.split('.').map(Number);
    return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
  }
  // Hex integer (e.g. 0x7f000001)
  if (/^0x[0-9a-f]+$/i.test(host)) {
    const num = Number.parseInt(host, 16);
    if (Number.isInteger(num) && num >= 0 && num <= 0xffffffff) return num >>> 0;
  }
  // Pure decimal integer (e.g. 2130706433)
  if (/^\d+$/.test(host)) {
    const num = Number(host);
    if (Number.isInteger(num) && num >= 0 && num <= 0xffffffff) return num >>> 0;
  }
  // Octal dotted-quad (e.g. 0177.0.0.1)
  if (/^0\d+(\.\d+){1,3}$/.test(host)) {
    return 0; // Always reject ambiguous octal IP representations
  }
  return null;
}

export function isBlockedIp(ipRaw: string): boolean {
  const ip = ipRaw.trim().toLowerCase().replace(/^\[|\]$/g, '');

  // Check IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice('::ffff:'.length);
    if (net.isIPv4(tail)) {
      return isBlockedIp(tail);
    }
    const hexParts = tail.split(':');
    if (hexParts.length === 2 && hexParts.every((p) => /^[0-9a-f]{1,4}$/.test(p))) {
      const high = Number.parseInt(hexParts[0], 16);
      const low = Number.parseInt(hexParts[1], 16);
      const ipv4 = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
      return isBlockedIp(ipv4);
    }
    return true;
  }

  const v4 = parseIpv4Int(ip);
  if (v4 !== null) {
    const a = (v4 >>> 24) & 0xff;
    const b = (v4 >>> 16) & 0xff;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    return false;
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    const normalized = ip.split('%')[0];
    const firstHextet = Number.parseInt(normalized.split(':')[0] || '0', 16);
    // fc00::/7 (Unique Local Address: fc00..fdff)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-local: fe80..febf)
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    // Multicast ff00::/8
    if ((firstHextet & 0xff00) === 0xff00) return true;
    return false;
  }

  return false;
}

export function isValidWebhookUrlSync(raw: string, allowlistEnv?: string): boolean {
  if (!raw.trim()) return true;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal')) {
      return false;
    }
    const allowlist = (allowlistEnv ?? process.env.WEBHOOK_ALLOWLIST_HOSTS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (allowlist.length > 0 && !allowlist.includes(host)) {
      return false;
    }
    if (net.isIP(host) || /^0x[0-9a-f]+$/i.test(host) || /^\d+$/.test(host) || /^0\d+(\.\d+){1,3}$/.test(host)) {
      if (isBlockedIp(host)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export type DnsLookupFn = (hostname: string) => Promise<Array<{ address: string; family: number }>>;

export async function isValidWebhookUrl(
  raw: string,
  options: { allowlistHosts?: string; lookupFn?: DnsLookupFn } = {}
): Promise<boolean> {
  if (!raw.trim()) return true;
  if (!isValidWebhookUrlSync(raw, options.allowlistHosts)) return false;
  const u = new URL(raw);
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    return !isBlockedIp(host);
  }
  const lookup = options.lookupFn ?? ((h: string) => dns.lookup(h, { all: true }));
  try {
    const records = await lookup(host);
    if (!records || records.length === 0) return false;
    return records.every((rec) => !isBlockedIp(rec.address));
  } catch {
    return false;
  }
}

// ---- JOSE HS256 JWT Manager with Mandatory exp, iss, aud, kid & jti Revocation (AUD-04) ----
export const JWT_ISSUER = 'blakty-api';
export const JWT_AUDIENCE = 'blakty-client';
export const JWT_KID = 'blakty-hmac-v1';

export class JwtTokenService {
  private readonly key: Uint8Array;
  private readonly revoked = new Map<string, number>(); // jti -> expMs

  constructor(secret: string) {
    this.key = new TextEncoder().encode(secret);
  }

  private pruneRevoked() {
    const now = Date.now();
    for (const [jti, exp] of this.revoked.entries()) {
      if (exp <= now) this.revoked.delete(jti);
    }
  }

  revoke(jti: string, expMs: number) {
    this.pruneRevoked();
    this.revoked.set(jti, expMs);
  }

  isRevoked(jti: string | undefined): boolean {
    if (!jti) return false;
    this.pruneRevoked();
    return this.revoked.has(jti);
  }

  async sign(payload: Record<string, unknown>): Promise<string> {
    const nowSec = Math.floor(Date.now() / 1000);
    const rawExp = typeof payload.exp === 'number' ? payload.exp : Date.now() + 8 * 3600 * 1000;
    const expSec = rawExp > 1e12 ? Math.floor(rawExp / 1000) : Math.floor(rawExp);
    const jti = typeof payload.jti === 'string' && payload.jti ? payload.jti : crypto.randomUUID();

    return new SignJWT({ ...payload, exp: expSec, jti })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT', kid: JWT_KID })
      .setIssuedAt(nowSec)
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setJti(jti)
      .setExpirationTime(expSec)
      .sign(this.key);
  }

  async verify<T extends object>(token: string): Promise<T | null> {
    if (!token || typeof token !== 'string') return null;
    try {
      const { payload, protectedHeader } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        typ: 'JWT',
      });
      if (typeof payload.exp !== 'number') return null;
      if (protectedHeader.kid && protectedHeader.kid !== JWT_KID) return null;
      if (this.isRevoked(payload.jti)) return null;
      return payload as unknown as T;
    } catch {
      return null;
    }
  }
}

// ---- Bounded LRU + TTL Cache (AUD-22) ----
export class LruTtlCache<T> {
  private readonly map = new Map<string, { value: T; expiresAt: number }>();
  private readonly maxEntries: number;
  private readonly sweepTimer?: ReturnType<typeof setInterval>;

  constructor(maxEntries = 500, sweepIntervalMs = 60_000) {
    this.maxEntries = maxEntries;
    if (sweepIntervalMs > 0) {
      this.sweepTimer = setInterval(() => this.sweepExpired(), sweepIntervalMs);
      this.sweepTimer.unref?.();
    }
  }

  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    // Refresh recency (move to end)
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      this.map.delete(oldestKey);
    }
  }

  sweepExpired(): number {
    const now = Date.now();
    let removed = 0;
    for (const [k, v] of this.map.entries()) {
      if (v.expiresAt <= now) {
        this.map.delete(k);
        removed += 1;
      }
    }
    return removed;
  }

  get size(): number {
    return this.map.size;
  }

  dispose(): void {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }
}

// ---- Handoff PIN Attempt Limiter (AUD-17) ----
export class PinAttemptLimiter {
  private readonly attempts = new Map<string, { count: number; lockedUntil: number }>();
  private readonly maxAttempts: number;
  private readonly lockMs: number;

  constructor(maxAttempts = 5, lockMs = 15 * 60 * 1000) {
    this.maxAttempts = maxAttempts;
    this.lockMs = lockMs;
  }

  private key(partnerId: string, orderId: string): string {
    return `${partnerId}::${orderId}`;
  }

  isLocked(partnerId: string, orderId: string): boolean {
    const rec = this.attempts.get(this.key(partnerId, orderId));
    if (!rec) return false;
    if (rec.lockedUntil > Date.now()) return true;
    if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
      this.attempts.delete(this.key(partnerId, orderId));
    }
    return false;
  }

  recordFailure(partnerId: string, orderId: string): { locked: boolean; remaining: number } {
    const k = this.key(partnerId, orderId);
    const now = Date.now();
    const prev = this.attempts.get(k);
    const count = prev && prev.lockedUntil <= now ? prev.count + 1 : 1;
    if (count >= this.maxAttempts) {
      this.attempts.set(k, { count, lockedUntil: now + this.lockMs });
      return { locked: true, remaining: 0 };
    }
    this.attempts.set(k, { count, lockedUntil: 0 });
    return { locked: false, remaining: this.maxAttempts - count };
  }

  reset(partnerId: string, orderId: string): void {
    this.attempts.delete(this.key(partnerId, orderId));
  }
}
