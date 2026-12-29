"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "@/lib/i18n/client";
import { ownerProof } from "@/lib/owner-proof";

type Mode = "login" | "setup" | "confirm" | "passkey";
type Setup = { uri: string; salt: string; email: string; expires: number };
const endpoint = "/api/owner-login";

async function exchange(url: string, body?: object) {
  const result = await fetch(url, {
    method: body ? "POST" : "GET", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store", redirect: "error", mode: "same-origin",
  });
  if (!result.ok) throw new Error(String(result.status));
  return result.json();
}

export function LoginForm() {
  const t = useTranslations();
  const [mode, setMode] = useState<Mode>("login");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const login = mode === "login";
  const enrolling = mode === "confirm";
  const needsCode = mode === "setup" || mode === "passkey";

  function switchTo(next: Mode) {
    setMode(next);
    setSetup(null);
    setNotice("");
  }
  useEffect(() => {
    setReady(true);
    if (location.hash === "#setup" || location.hash === "#passkey") {
      switchTo(location.hash === "#setup" ? "setup" : "passkey");
      history.replaceState(history.state, "", location.pathname);
    }
  }, []);
  useEffect(() => {
    if (!setup) return;
    const timer = window.setTimeout(() => {
      switchTo("setup");
      setNotice("Setup expired. Generate another code.");
    }, Math.max(0, setup.expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [setup]);

  async function verify(action: Mode | "quick", form?: FormData) {
    if (busy) return;
    const read = (name: string) => String(form?.get(name) ?? "");
    const code = read("code").trim();
    setNotice("");
    setBusy(true);
    try {
      if (action === "quick" || action === "passkey") {
        const optionsJSON = await exchange("/api/passkey", { step: "begin", code: action === "passkey" ? code : undefined });
        const response = action === "passkey"
          ? await startRegistration({ optionsJSON })
          : await startAuthentication({ optionsJSON });
        const result = await exchange("/api/passkey", { step: "finish", response });
        if (result.registered) {
          switchTo("login");
          setNotice("Passkey saved. Sign in with it to continue.");
          return;
        }
      } else if (action === "setup") {
        const pending: Setup = await exchange(endpoint, { step: "setup", code });
        setSetup(pending);
        setMode("confirm");
        return;
      } else {
        const password = read("password");
        if (action === "confirm" && password !== read("repeat")) {
          setNotice("Passwords do not match.");
          return;
        }
        const salt = action === "confirm" ? setup?.salt : (await exchange(endpoint)).salt;
        if (!salt) {
          setNotice("Set up your password and 2FAS first.");
          return;
        }
        const proof = await ownerProof(password, salt);
        await exchange(endpoint, {
          step: action, proof, otp: read("otp").trim(),
          email: action === "login" ? read("email").trim() : undefined,
        });
      }
      setSetup(null);
      window.location.replace("/admin");
    } catch (error) {
      const status = error instanceof Error ? error.message : "";
      setNotice(status === "429" ? "Too many attempts. Try again in a few minutes."
        : status === "503" || error instanceof TypeError ? "Login service unavailable. Please retry."
        : action === "login" ? "Check your email and password and use a fresh code."
        : action === "quick" ? "Passkey verification did not finish. Try again."
        : action === "confirm" ? "Try a fresh 2FAS code. Check your phone clock."
        : "Check your one-time code and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verify(mode, new FormData(event.currentTarget));
  }

  return (
    <div className="w-full">
      <h1 className="admin-title">{t(login ? "Sign in" : mode === "passkey" ? "Register a passkey" : "Set up password and 2FAS")}</h1>
      <p className="mt-2 mb-5 text-[12.5px] leading-relaxed text-muted">
        {t(login ? "Use the six-digit code from your authenticator."
          : enrolling ? "In 2FAS Auth, tap + and scan this QR code. Keep it private."
          : mode === "setup" ? "Run npm run db:owner -- --remote --totp on your computer. Paste the private code within 10 minutes."
          : "Enter the one-time code from the owner CLI. It expires in 10 minutes.")}
      </p>
      <form key={mode} onSubmit={submit} method="post">
        <fieldset className="min-w-0 space-y-4" disabled={!ready || busy}>
        {needsCode && <label className="block">
          <span className="label mb-2 block">{t("One-time code")}</span>
          <input className="field" type="password" name="code" autoComplete="off" required minLength={43} maxLength={43} spellCheck={false} />
        </label>}
        {enrolling && setup && (
          <div className="text-center">
            <QRCodeSVG className="mx-auto rounded" value={setup.uri} size={196} level="M" marginSize={4} />
            <details className="mt-2 text-xs text-muted">
              <summary className="cursor-pointer">{t("Can't scan? Enter the setup key manually.")}</summary>
              <code className="mt-2 block select-all break-all">{new URL(setup.uri).searchParams.get("secret")}</code>
            </details>
          </div>
        )}
        {!needsCode && <>
          <label className="block">
            <span className="label mb-2 block">{t("Email")}</span>
            <input className="field" type="email" name="email" required autoComplete="username"
              readOnly={enrolling} defaultValue={setup?.email} maxLength={254} autoCapitalize="none" />
          </label>
          <label className="block">
            <span className="label mb-2 block">{t(login ? "Password" : "New password · 16 or more characters")}</span>
            <input className="field" type="password" name="password" required minLength={16} maxLength={256}
              autoComplete={login ? "current-password" : "new-password"} />
          </label>
          {enrolling && <label className="block">
            <span className="label mb-2 block">{t("Confirm password")}</span>
            <input className="field" type="password" name="repeat" required minLength={16} maxLength={256} autoComplete="new-password" />
          </label>}
          <label className="block">
            <span className="label mb-2 block">{t("Authenticator code")}</span>
            <input className="field font-mono tracking-[.24em]" type="text" name="otp" id="totp" autoComplete="one-time-code"
              inputMode="numeric" required pattern="[0-9]{6}" maxLength={6} placeholder="000000" />
          </label>
        </>}
        {notice && <p role="status" className="text-xs leading-relaxed text-fg">{t(notice)}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {t(login ? "Enter workspace" : mode === "setup" ? "Show setup QR code" : enrolling ? "Verify and sign in" : "Create passkey")}
        </button>
        </fieldset>
      </form>
      {login && <button type="button" disabled={busy} onClick={() => void verify("quick")}
        className="btn btn-ghost mt-3 w-full" data-action="use-passkey">
        <Fingerprint className="h-4 w-4" />{t("Sign in with a passkey")}
      </button>}
      <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-3 border-t border-line/10 pt-4 text-xs text-muted">
        {login ? <>
          <button type="button" disabled={busy} onClick={() => switchTo("setup")} className="hover:text-fg" data-action="setup">{t("Set up password and 2FAS")}</button>
          <button type="button" disabled={busy} onClick={() => switchTo("passkey")} className="hover:text-fg" data-action="register-passkey">{t("Register a passkey")}</button>
        </> : <button type="button" disabled={busy} onClick={() => switchTo("login")} className="hover:text-fg">{t("Back to sign in")}</button>}
      </div>
    </div>
  );
}
