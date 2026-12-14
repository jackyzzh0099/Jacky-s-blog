// Run the expensive password derivation in the owner's browser, off the Worker.
// This output is credential-equivalent. Send it only to the same-origin action.
export async function derivePassword(email: string, password: string): Promise<string> {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = encoder.encode("field-notes:owner:v1:" + email.trim().toLowerCase());
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt }, material, 256,
  );
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
}
