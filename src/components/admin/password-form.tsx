"use client";

import { useActionState } from "react";
import { changePassword } from "@/lib/actions/auth";
import { derivePassword } from "@/lib/derive-password";
import { useTranslations } from "@/lib/i18n/client";

export function PasswordForm({ email }: { email: string }) {
  const t = useTranslations();
  const [state, action, pending] = useActionState<{ error?: string } | null, FormData>(
    async (previous, form) => {
      const next = String(form.get("next") ?? "");
      if (next.length < 12) return { error: "Use at least 12 characters." };
      if (next !== form.get("confirm")) return { error: "Passwords do not match." };
      const data = new FormData();
      data.set("current", await derivePassword(email, String(form.get("current") ?? "")));
      data.set("next", await derivePassword(email, next));
      return changePassword(previous, data);
    }, null,
  );
  return (
    <form action={action}>
      <h2 className="border-b border-line/10 pb-3 text-sm font-medium">{t("Change password")}</h2>
      <input type="hidden" autoComplete="username" value={email} />
      {[
        ["current", "Current password"],
        ["next", "New password"],
        ["confirm", "Confirm new password"],
      ].map(([name, label]) => (
        <label key={name} className="mt-4 block text-xs text-muted">
          {t(label)}
          <input className="field mt-2" required type="password" name={name}
            minLength={name === "current" ? 1 : 12} maxLength={256}
            autoComplete={name === "current" ? "current-password" : "new-password"} />
        </label>
      ))}
      <p className="mt-3 text-xs leading-relaxed text-muted">{t("Use at least 12 characters. Changing your password signs you out on all devices.")}</p>
      {state?.error && <p role="alert" className="mt-3 text-xs text-[#E88BA0]">{t(state.error)}</p>}
      <button type="submit" disabled={pending} className="btn btn-ghost mt-4">{t(pending ? "Saving…" : "Change password")}</button>
    </form>
  );
}
