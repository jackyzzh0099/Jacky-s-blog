import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Language } from "./i18n/catalog";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function calendarDate(value: string | Date | null | undefined) {
  const date = toDate(value);
  // Display publication dates in Shanghai time, including late-night edits.
  return date && new Date(date.getTime() + 8 * 3600_000);
}

/** `11 Nov 2026` — used in dense metadata rows. */
export function formatDate(value: string | Date | null | undefined, language: Language = "en"): string {
  const date = calendarDate(value);
  if (!date) return "—";
  if (language === "zh") return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** `NOV 11, 2026` — monospaced label variant. */
export function formatDateUpper(value: string | Date | null | undefined, language: Language = "en"): string {
  if (language === "zh") return formatDate(value, language);
  const date = calendarDate(value);
  if (!date) return "—";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`.toUpperCase();
}

/** `2026-11-11` */
export function formatDateISO(value: string | Date | null | undefined): string {
  const date = calendarDate(value);
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

/** `2026.11` — archive grouping. */
export function formatMonth(value: string | Date | null | undefined): string {
  const date = calendarDate(value);
  if (!date) return "—";
  return `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function relativeTime(value: string | Date | null | undefined, language: Language = "en"): string {
  const date = toDate(value);
  if (!date) return "—";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return language === "zh" ? "刚刚" : "just now";
  if (minutes < 60) return language === "zh" ? `${minutes} 分钟前` : `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return language === "zh" ? `${hours} 小时前` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return language === "zh" ? `${days} 天前` : `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return language === "zh" ? `${months} 个月前` : `${months}mo ago`;
  const years = Math.round(months / 12);
  return language === "zh" ? `${years} 年前` : `${years}y ago`;
}

/**
 * Reading time: 220 wpm for latin words, 420 characters per minute for CJK.
 * Picks whichever estimate is larger so mixed-language posts stay honest.
 */
export function estimateReadingTime(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*_~\-|]/g, " ");

  const cjk = (text.match(/[\u4e00-\u9fa5\u3040-\u30ff]/g) ?? []).length;
  const words = text
    .replace(/[\u4e00-\u9fa5\u3040-\u30ff]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

  const minutes = Math.max(words / 220, cjk / 420);
  return Math.max(1, Math.round(minutes));
}

// OpenNext can pass a percent-encoded path segment while D1 stores Unicode.
export function decodeRouteSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/['’"]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function truncate(text: string, length = 160): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trimEnd()}…`;
}

/** Escapes a string for safe inclusion in a regular expression. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function groupBy<T, K extends string>(
  items: T[],
  key: (item: T) => K,
): Record<K, T[]> {
  return items.reduce(
    (acc, item) => {
      const k = key(item);
      (acc[k] ||= []).push(item);
      return acc;
    },
    {} as Record<K, T[]>,
  );
}
