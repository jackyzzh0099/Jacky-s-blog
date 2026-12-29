// Do the expensive KDF in the browser. Treat its output as secret and use same-origin HTTPS only.
export async function ownerProof(password: string, salt: string) {
  if (!/^[0-9a-f]{32}$/.test(salt)) throw new Error("Invalid salt");
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt: encoder.encode("blog-mfa-v1:" + salt),
  }, material, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
}
