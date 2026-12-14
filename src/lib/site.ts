import { cache } from "react";

import { readSettings } from "./db/queries";

export interface SocialLink {
  label: string;
  href: string;
}

export type MarkdownHeadingColors = "default" | "colorful";

export interface SiteSettings {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  author: string;
  role: string;
  location: string;
  email: string;
  github: string;
  x: string;
  instagram: string;
  rss: string;
  established: string;
  version: string;
  footerNote: string;
  markdownHeadingColors: MarkdownHeadingColors;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  name: "Field Notes",
  shortName: "Notes",
  tagline: "Notes from the workbench",
  description: "A collection of articles, experiments and project notes.",
  author: "Editor",
  role: "Writer",
  location: "Online",
  email: "",
  github: "",
  x: "",
  instagram: "",
  rss: "/feed.xml",
  established: "2026",
  version: "3",
  footerNote: "Written in Markdown.",
  markdownHeadingColors: "default",
};

const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];
const OPTIONAL_LINKS = new Set<keyof SiteSettings>(["email", "github", "x", "instagram", "rss"]);

/** Defaults merged with values edited in /admin/settings. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  let stored: Record<string, string> = {};
  try {
    stored = await readSettings();
  } catch {
    stored = {};
  }

  const merged = { ...DEFAULT_SETTINGS };
  for (const key of SETTING_KEYS) {
    const value = stored[key];
    if (key === "version" && value === "1.0.0") continue;
    if (key === "markdownHeadingColors") {
      if (value === "colorful") merged[key] = value;
    } else if (typeof value === "string" && (value.trim() || OPTIONAL_LINKS.has(key))) {
      merged[key] = value.trim();
    }
  }
  return merged;
});

export function socialLinks(settings: SiteSettings): SocialLink[] {
  return [
    { label: "Email", href: settings.email ? `mailto:${settings.email}` : "" },
    { label: "GitHub", href: settings.github },
    { label: "X", href: settings.x },
    { label: "Instagram", href: settings.instagram },
    { label: "RSS", href: settings.rss },
  ].filter((link) => Boolean(link.href));
}

