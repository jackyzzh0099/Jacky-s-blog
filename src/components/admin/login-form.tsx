"use client";

import { derivePassword } from "@/lib/derive-password";
import { ArrowRight, Loader2 } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { loginAction, type LoginState } from "@/lib/actions/auth";
import { useTranslations } from "@/lib/i18n/client";

function SubmitButton() {
  const t = useTranslations();
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full">
      {pending ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {t("Verifying")}
        </>
      ) : (
        <>
          {t("Enter workspace")}
          <ArrowRight className="h-3.5 w-3.5" />
        </>
      )}
    </button>
  );
}

export function LoginForm() {
  const t = useTranslations();
  const [state, formAction] = useActionState<LoginState | null, FormData>(
    async (previous, form) => {
      const email = String(form.get("email") ?? "");
      const password = String(form.get("password") ?? "");
      if (!password) return { error: "Enter your password.", email };
      const data = new FormData();
      data.set("email", email);
      data.set("password", await derivePassword(email, password));
      return loginAction(previous, data);
    },
    null,
  );

  return (
    <form action={formAction} className="w-full">
      <div className="mb-8">
        <h1 className="admin-title">
          {t("Sign in")}
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          {t("Sign in with your email and password.")}
        </p>
      </div>

      <div className="space-y-4">
        <label className="block">
          <span className="label mb-2 block">{t("Email")}</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            defaultValue={state?.email ?? ""}
            placeholder="you@example.com"
            className="field"
          />
        </label>

        <label className="block">
          <span className="label mb-2 block">{t("Password")}</span>
          <input
            name="password"
            maxLength={256}
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••••"
            className="field"
          />
        </label>
      </div>

      {state?.error && (
        <p
          role="alert"
          className="mt-4 border border-[#E88BA0]/30 bg-[#E88BA0]/[0.06] px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[#E88BA0]"
        >
          {t(state.error)}
        </p>
      )}

      <div className="mt-6">
        <SubmitButton />
      </div>
    </form>
  );
}
