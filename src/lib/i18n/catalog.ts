import { messages } from "./messages.zh";

export type Language = "en" | "zh";
export const LANGUAGE_COOKIE = "jb-locale";

const zh: Record<string, string> = {
  ...messages,
  Home: "首页",
  Writing: "文章",
  Projects: "项目",
  Archive: "归档",
  About: "关于",
  "Skip to content": "跳转到正文",
};

export function createTranslator(language: Language) {
  function translate(message: string, values?: Record<string, string | number>) {
    const text = language === "zh"
      ? (Object.hasOwn(zh, message) ? zh[message] : message)
      : message;
    return values ? text.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match)) : text;
  }
  return Object.assign(translate, {
    language,
    count: (value: number, singular: string, plural = singular + "s") =>
      `${value} ${translate(value === 1 ? singular : plural)}`,
  });
}
