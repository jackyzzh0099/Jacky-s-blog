import { randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { clearLoginFailures, createSession, sha256, takeLoginAttempt } from "@/lib/auth";
import { cloudflareEnv, one } from "@/lib/db/client";
import { acceptedStep, enroll, matches, verifier } from "@/lib/owner-mfa";
import { cookieOptions, TOKEN_FORMAT } from "@/lib/session-cookie";

const SETUP_COOKIE = "__Host-jb_setup";
const factors = { proof: z.string().regex(/^[0-9a-f]{64}$/), otp: z.string().regex(/^\d{6}$/) };
const schema = z.discriminatedUnion("step", [
  z.object({ step: z.literal("setup"), code: z.string().regex(TOKEN_FORMAT) }).strict(),
  z.object({ step: z.literal("confirm"), ...factors }).strict(),
  z.object({ step: z.literal("login"), email: z.string().trim().email().max(254), ...factors }).strict(),
]);
type RecordKey = { id: string; user_id: string; sealed_secret: string };
const reply = (status: number, data: object = {}) =>
  Response.json(data, {status, headers: {"Cache-Control":"private, no-store"}});

// A single owner has a public random salt. No email or OTP seed is returned here.
export async function GET() {
  const row = await one<{salt: string}>(
    "SELECT salt FROM owner_mfa JOIN users ON users.id = owner_mfa.user_id WHERE users.role = 'owner'",
  );
  return reply(200, { salt: row?.salt ?? null });
}

async function startSetup(code: string) {
  const hash = sha256(code);
  const owner = await one<{email: string}>(
    `SELECT u.email FROM owner_mfa_setup s JOIN users u ON u.id = s.user_id
     WHERE s.invite_hash = ? AND s.expires_at > ? AND u.role = 'owner'`, [hash, Date.now()],
  );
  if (!owner) return reply(403);
  const flow = randomBytes(32).toString("base64url");
  const salt = randomBytes(16).toString("hex");
  const id = randomUUID();
  const { uri, sealed } = enroll(id, owner.email);
  // Exchange the invitation exactly once. Replaying the code must not reveal the QR again.
  const saved = await one<{expires_at: number}>(
    `UPDATE owner_mfa_setup SET invite_hash=NULL, flow_hash=?, id=?, salt=?, sealed_secret=?
     WHERE invite_hash=? AND expires_at>? RETURNING expires_at`,
    [sha256(flow), id, salt, sealed, hash, Date.now()],
  );
  if (!saved) return reply(403);
  (await cookies()).set(SETUP_COOKIE, flow, { ...cookieOptions, expires: new Date(saved.expires_at) });
  return reply(200, { email: owner.email, uri, salt, expires: saved.expires_at });
}

async function confirm(proof: string, otp: string) {
  const jar = await cookies();
  const flow = jar.get(SETUP_COOKIE)?.value;
  if (!flow || !TOKEN_FORMAT.test(flow)) return null;
  const hash = sha256(flow);
  const row = await one<RecordKey>(
    "SELECT id,user_id,sealed_secret FROM owner_mfa_setup WHERE flow_hash=? AND expires_at>?", [hash, Date.now()],
  );
  if (!row) return null;
  const step = acceptedStep(row.id, row.sealed_secret, otp);
  if (step === null) return null;
  // Replacement invalidates previous password sessions via FK. Passkeys remain independent.
  // The insert trigger consumes the setup in the same statement, even under concurrent submits.
  const saved = await one<{id: string}>(
    `INSERT OR REPLACE INTO owner_mfa(id,user_id,salt,verifier,sealed_secret,last_step)
     SELECT s.id,s.user_id,s.salt,?,s.sealed_secret,? FROM owner_mfa_setup s
     JOIN users u ON s.user_id=u.id WHERE u.role='owner' AND s.flow_hash=? AND s.id=? AND s.expires_at>?
     RETURNING id`, [verifier(row.id, proof), step, hash, row.id, Date.now()],
  );
  if (saved) jar.set(SETUP_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return saved;
}

async function authenticate(email: string, proof: string, otp: string) {
  const row = await one<RecordKey & {email: string; verifier: string}>(
    `SELECT m.id,m.user_id,m.sealed_secret,m.verifier,u.email FROM owner_mfa m
     JOIN users u ON u.id=m.user_id WHERE u.role='owner'`,
  );
  if (!row || !matches(row.id, proof, row.verifier) || row.email.toLowerCase() !== email.toLowerCase()) return null;
  // Cap guesses across IPs once the password is known, without allowing anonymous account lockouts.
  const limit = "otp:" + row.id;
  if (await takeLoginAttempt(limit)) return null;
  const step = acceptedStep(row.id, row.sealed_secret, otp);
  if (step === null) return null;
  const used = await one<{id:string}>(
    "UPDATE owner_mfa SET last_step=? WHERE id=? AND last_step<? RETURNING id", [step, row.id, step],
  );
  if (used) await clearLoginFailures(limit);
  return used;
}

export async function POST(request: Request) {
  const origin = new URL(cloudflareEnv().ADMIN_ORIGIN);
  if ((origin.protocol !== "https:" && origin.hostname !== "localhost") ||
      request.headers.get("origin") !== origin.origin || request.headers.get("host") !== origin.host ||
      request.headers.get("content-type") !== "application/json") return reply(403);
  const size = Number(request.headers.get("content-length"));
  if (!(size > 0 && size <= 4096)) return reply(400);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400);
  const body = parsed.data;
  const limit = (body.step === "login" ? "login:" : "setup:") + (request.headers.get("cf-connecting-ip")?.trim() || "unknown");
  try {
    if (await takeLoginAttempt(limit)) return reply(429);
    if (body.step === "setup") return await startSetup(body.code);
    const result = body.step === "confirm" ? await confirm(body.proof, body.otp)
      : await authenticate(body.email, body.proof, body.otp);
    if (!result) return reply(403);
    await createSession("mfa", result.id, request.headers.get("user-agent"));
    await clearLoginFailures(limit);
    return reply(200, { ok: true });
  } catch {
    // Do not log factors, QR, request body or raw errors.
    return reply(503);
  }
}
