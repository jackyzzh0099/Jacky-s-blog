export const SESSION_COOKIE = "__Host-jb_session";
export const FLOW_COOKIE = "__Host-jb_webauthn";
export const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;
export const cookieOptions = {
  path: "/", secure: true, httpOnly: true, sameSite: "strict",
} as const;
