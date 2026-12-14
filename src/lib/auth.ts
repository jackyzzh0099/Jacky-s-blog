import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { run, one } from "./db/client";
import type { UserRow } from "./db/queries";
import { findUserByEmail } from "./db/queries";
import { sha256, verifyPassword } from "./password";

export const SESSION_COOKIE = "jb_session";
const SESSION_TTL_DAYS = 7;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const DUMMY_HASH = "pbkdf2-v1:" + "0".repeat(32) + ":" + "0".repeat(64);

export async function takeLoginAttempt(ip: string): Promise<number> {
  const now = Date.now();
  const key = sha256(ip);
  const threshold = now - WINDOW_MS;
  const existing = await one<{ count: number; started_at: number }>(
    `SELECT count, started_at FROM login_attempts WHERE ip_hash = ? AND started_at > ?`,
    [key, threshold],
  );
  if (existing && existing.count >= MAX_ATTEMPTS) {
    return Math.max(1, Math.ceil((existing.started_at - threshold) / 60000));
  }
  const attempt = await one<{ count: number; started_at: number }>(
    `INSERT INTO login_attempts (ip_hash, count, started_at) VALUES (?, 1, ?)
     ON CONFLICT(ip_hash) DO UPDATE SET
       count = CASE WHEN started_at <= ? THEN 1 ELSE count + 1 END,
       started_at = CASE WHEN started_at <= ? THEN excluded.started_at ELSE started_at END
     RETURNING count, started_at`,
    [key, now, threshold, threshold],
  );
  return attempt && attempt.count > MAX_ATTEMPTS
    ? Math.max(1, Math.ceil((attempt.started_at - threshold) / 60000))
    : 0;
}

export async function clearLoginFailures(ip: string): Promise<void> {
  await run(`DELETE FROM login_attempts WHERE ip_hash = ? OR started_at < ?`, [sha256(ip), Date.now() - WINDOW_MS]);
}

/* ── Sessions ──────────────────────────────────────────────────────────────── */

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export async function createSession(
  user: UserRow,
  userAgent: string | null,
): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_DAYS * 864e5);

  await run(
    `INSERT INTO sessions (token_hash, user_id, user_agent, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [sha256(token), user.id, userAgent, now.toISOString(), expires.toISOString()],
  );

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });

  // Opportunistic cleanup of expired sessions.
  await run(`DELETE FROM sessions WHERE expires_at < ?`, [now.toISOString()]);
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await run(`DELETE FROM sessions WHERE token_hash = ?`, [sha256(token)]);
  }
  jar.delete(SESSION_COOKIE);
}

/** Resolves the current user from the session cookie. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  return one<SessionUser>(
    `SELECT u.id, u.email, u.name, u.role FROM users u
     JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ? AND s.expires_at > ?`,
    [sha256(token), new Date().toISOString()],
  );
});

/** For pages and actions that must not render without an authenticated owner. */
export async function requireUser(redirectTo = "/admin/login"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(redirectTo);
  return user;
}

/** Throws instead of redirecting — used inside mutation entry points. */
export async function assertUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function authenticate(
  email: string,
  password: string,
): Promise<UserRow | null> {
  const user = await findUserByEmail(email);
  const valid = verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  return valid ? user : null;
}
