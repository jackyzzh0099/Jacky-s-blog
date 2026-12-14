"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  authenticate,
  clearLoginFailures,
  createSession,
  destroySession,
  requireUser,
  takeLoginAttempt,
} from "@/lib/auth";
import { findUserById, updatePassword } from "@/lib/db/queries";
import { DERIVED_PASSWORD, passwordVerifier, verifyPassword } from "@/lib/password";

export interface LoginState {
  error?: string;
  email?: string;
}

export async function loginAction(
  _prev: LoginState | null,
  formData: FormData,
): Promise<LoginState> {
  const headerList = await headers();
  const credentials = z.object({
    email: z.string().trim().min(3, "Enter your email address."),
    password: z.string().regex(DERIVED_PASSWORD, "Enter your password."),
  });
  const parsed = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the form and try again.",
      email: String(formData.get("email") ?? ""),
    };
  }

  const ip =
    headerList.get("cf-connecting-ip") ??
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerList.get("x-real-ip") ??
    "local";

  const retryInMinutes = await takeLoginAttempt(ip);
  if (retryInMinutes) {
    return {
      error: "Too many attempts. Try again in a few minutes.",
      email: parsed.data.email,
    };
  }

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) {
    return {
      error: "Those credentials do not match an account.",
      email: parsed.data.email,
    };
  }

  await clearLoginFailures(ip);
  await createSession(user, headerList.get("user-agent"));
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

export async function changePassword(
  _prev: { error?: string } | null,
  formData: FormData,
): Promise<{ error?: string }> {
  const user = await requireUser();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const record = await findUserById(user.id);
  if (!record || !verifyPassword(current, record.password_hash)) {
    return { error: "Current password is incorrect." };
  }
  if (!DERIVED_PASSWORD.test(next) || current === next) return { error: "Choose a different password." };
  if (!await updatePassword(user.id, record.password_hash, passwordVerifier(next))) {
    return { error: "Your password changed. Sign in again." };
  }
  await destroySession();
  redirect("/admin/login");
}
