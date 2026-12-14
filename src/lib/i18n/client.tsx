"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { createTranslator, type Language } from "./catalog";

const LanguageContext = createContext(createTranslator("zh"));

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  const t = useMemo(() => createTranslator(language), [language]);
  return <LanguageContext.Provider value={t}>{children}</LanguageContext.Provider>;
}

export function useTranslations() {
  return useContext(LanguageContext);
}
