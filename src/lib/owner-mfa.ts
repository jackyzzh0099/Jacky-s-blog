import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { cloudflareEnv } from "./db/client";

function key(purpose: "totp" | "password") {
  const master = cloudflareEnv().BLOG_AUTH_KEY;
  if (!master || !/^[a-f0-9]{64}$/.test(master)) throw new Error("Missing login key");
  return Buffer.from(hkdfSync("sha256", Buffer.from(master, "hex"), "", "blog-owner-v1/" + purpose, 32));
}

export function verifier(id: string, proof: string) {
  return createHmac("sha256", key("password")).update(id + ":" + proof).digest("hex");
}

export function matches(id: string, proof: string, stored: string) {
  return timingSafeEqual(Buffer.from(verifier(id, proof), "hex"), Buffer.from(stored, "hex"));
}

function totp(secret: Secret, label: string) {
  return new TOTP({ issuer: "Field Notes", label, secret, algorithm: "SHA1", digits: 6, period: 30 });
}

export function enroll(id: string, email: string) {
  const secret = new Secret({ size: 20 });
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key("totp"), iv);
  cipher.setAAD(Buffer.from(id));
  const sealed = Buffer.concat([iv, cipher.update(secret.base32, "ascii"), cipher.final(), cipher.getAuthTag()]);
  return { uri: totp(secret, email).toString(), sealed: sealed.toString("base64url") };
}

export function acceptedStep(id: string, sealed: string, token: string) {
  const data = Buffer.from(sealed, "base64url");
  const decoder = createDecipheriv("aes-256-gcm", key("totp"), data.subarray(0, 12));
  decoder.setAAD(Buffer.from(id));
  decoder.setAuthTag(data.subarray(-16));
  const secret = Buffer.concat([decoder.update(data.subarray(12, -16)), decoder.final()]).toString("ascii");
  const otp = totp(Secret.fromBase32(secret), "owner");
  const timestamp = Date.now();
  const delta = otp.validate({ token, timestamp, window: 1 });
  return delta === null ? null : otp.counter({ timestamp }) + delta;
}
