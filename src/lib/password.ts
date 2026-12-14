import crypto from "node:crypto";

export const DERIVED_PASSWORD = /^[a-f0-9]{64}$/;

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function passwordVerifier(derived: string): string {
  if (!DERIVED_PASSWORD.test(derived)) throw new Error("Invalid credential format");
  const salt = crypto.randomBytes(16).toString("hex");
  return "pbkdf2-v1:" + salt + ":" + sha256(salt + ":" + derived);
}

export function verifyPassword(derived: string, stored: string): boolean {
  const match = /^pbkdf2-v1:([a-f0-9]{32}):([a-f0-9]{64})$/.exec(stored);
  if (!match || !DERIVED_PASSWORD.test(derived)) return false;
  const digest = sha256(match[1] + ":" + derived);
  return crypto.timingSafeEqual(Buffer.from(digest, "hex"), Buffer.from(match[2], "hex"));
}
