import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { clearLoginFailures, createSession, sha256, takeLoginAttempt } from "@/lib/auth";
import { all, batch, cloudflareEnv, one, prepare, run } from "@/lib/db/client";
import { FLOW_COOKIE, TOKEN_FORMAT, cookieOptions } from "@/lib/session-cookie";

const timeout = 120_000;
const algorithms = [-7, -257]; // ES256 and RS256
type Challenge = { challenge: string; invite_hash: string | null };
type StoredKey = { public_key: string; counter: number; user_id: string };

function reply(data: unknown = { ok: false }, status = 403) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function begin(rpID: string, code: unknown) {
  let options;
  let invite = null;
  if (code !== undefined) {
    if (typeof code !== "string" || !TOKEN_FORMAT.test(code)) return reply();
    invite = sha256(code);
    const owner = await one<{ id: string; name: string }>(
      `SELECT u.id, u.name FROM passkey_invites i JOIN users u ON u.id = i.user_id
       WHERE u.role = 'owner' AND i.token_hash = ? AND i.expires_at > ?`, [invite, Date.now()],
    );
    if (!owner) return reply();
    options = await generateRegistrationOptions({
      rpID, rpName: "Field Notes", userName: owner.name, userID: new TextEncoder().encode(owner.id),
      timeout, attestationType: "none", supportedAlgorithmIDs: algorithms,
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      excludeCredentials: await all<{ id: string }>("SELECT id FROM passkeys WHERE user_id = ?", [owner.id]),
    });
  } else {
    options = await generateAuthenticationOptions({ rpID, timeout, userVerification: "required" });
  }
  const flow = randomBytes(32).toString("base64url");
  const now = Date.now();
  await batch([
    prepare("DELETE FROM passkey_challenges WHERE expires_at <= ?", [now]),
    prepare("INSERT INTO passkey_challenges (flow_hash,challenge,invite_hash,expires_at) VALUES (?,?,?,?)",
      [sha256(flow), options.challenge, invite, now + timeout]),
  ]);
  (await cookies()).set(FLOW_COOKIE, flow, { ...cookieOptions, maxAge: timeout / 1000 });
  return reply(options, 200);
}

async function finish(origin: URL, response: AuthenticationResponseJSON | RegistrationResponseJSON) {
  const jar = await cookies();
  const flow = jar.get(FLOW_COOKIE)?.value;
  if (!flow || !TOKEN_FORMAT.test(flow)) return false;
  jar.set(FLOW_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  // Consume atomically even on failed verification. The client cannot change the operation.
  const pending = await one<Challenge>(
    "DELETE FROM passkey_challenges WHERE flow_hash = ? AND expires_at > ? RETURNING challenge,invite_hash",
    [sha256(flow), Date.now()],
  );
  if (!pending || typeof response?.id !== "string" || response.id.length > 2048) return false;
  const checks = {
    expectedChallenge: pending.challenge, expectedOrigin: origin.origin,
    expectedRPID: origin.hostname, requireUserVerification: true,
  };
  if (pending.invite_hash) {
    const result = await verifyRegistrationResponse({
      ...checks, response: response as RegistrationResponseJSON, supportedAlgorithmIDs: algorithms,
    });
    if (!result.verified) return false;
    const key = result.registrationInfo.credential;
    // Re-check expiry and revocation at commit time. The insert trigger consumes the invite.
    const saved = await one<{ id: string }>(
      `INSERT INTO passkeys (id,user_id,public_key,counter,created_at)
       SELECT ?,u.id,?,?,? FROM passkey_invites i JOIN users u ON u.id = i.user_id
       WHERE i.token_hash = ? AND i.expires_at > ? AND u.role = 'owner' RETURNING id`,
      [key.id, Buffer.from(key.publicKey).toString("base64url"), key.counter, Date.now(), pending.invite_hash, Date.now()],
    );
    return saved?.id === key.id ? { registered: true as const } : false;
  }
  const key = await one<StoredKey>("SELECT user_id,public_key,counter FROM passkeys WHERE id = ?", [response.id]);
  const assertion = response as AuthenticationResponseJSON;
  if (!key || assertion.response.userHandle !== Buffer.from(key.user_id).toString("base64url")) return false;
  const result = await verifyAuthenticationResponse({
    ...checks, response: assertion,
    credential: { id: assertion.id, publicKey: new Uint8Array(Buffer.from(key.public_key, "base64url")), counter: key.counter },
  });
  if (!result.verified) return false;
  const updated = await run(
    "UPDATE passkeys SET counter = ? WHERE id = ? AND counter = ? AND public_key = ?",
    [result.authenticationInfo.newCounter, assertion.id, key.counter, key.public_key],
  );
  return updated.meta.changes === 1 ? { registered: false as const, id: assertion.id } : false;
}

export async function POST(request: Request) {
  const origin = new URL(cloudflareEnv().ADMIN_ORIGIN);
  if ((origin.protocol !== "https:" && origin.hostname !== "localhost") ||
      request.headers.get("origin") !== origin.origin || request.headers.get("host") !== origin.host ||
      request.headers.get("content-type") !== "application/json") return reply();
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 65536) return reply();
  const ip = request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  try {
    const body = await request.json();
    if (body.step === "begin") {
      if (await takeLoginAttempt(ip)) return reply(undefined, 429);
      return await begin(origin.hostname, body.code);
    }
    if (body.step !== "finish") return reply();
    const outcome = await finish(origin, body.response);
    if (!outcome) return reply();
    if (!outcome.registered) await createSession("passkey", outcome.id, request.headers.get("user-agent"));
    await clearLoginFailures(ip);
    return reply({ registered: outcome.registered }, 200);
  } catch {
    // Never log the request, invitation, assertion, or verifier error details.
    return reply();
  }
}
