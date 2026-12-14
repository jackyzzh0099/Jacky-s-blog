import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { createTranslator, LANGUAGE_COOKIE } from "./catalog";

export const getTranslations = cache(async () => {
  const cookie = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  return createTranslator(cookie === "en" ? "en" : "zh");
});
