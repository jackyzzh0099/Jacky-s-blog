"use client";

import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { InlineNotice } from "./bits";
import { saveSettings } from "@/lib/actions/settings";
import type { SiteSettings } from "@/lib/site";
import { useTranslations } from "@/lib/i18n/client";

type TextSetting = Exclude<keyof SiteSettings, "markdownHeadingColors">;

const GROUPS: { title: string; fields: { key: TextSetting; label: string; hint?: string; area?: boolean }[] }[] = [
  {
    title: "Identity",
    fields: [
      { key: "name", label: "Site name" },
      { key: "shortName", label: "Wordmark" },
      { key: "tagline", label: "Tagline" },
      { key: "description", label: "Description", hint: "Used for SEO and social cards", area: true },
      { key: "author", label: "Author" },
      { key: "role", label: "Role" },
      { key: "location", label: "Location" },
      { key: "established", label: "Established" },
      { key: "version", label: "Version" },
      { key: "footerNote", label: "Footer note" },
    ],
  },
  {
    title: "Elsewhere",
    fields: [
      { key: "email", label: "Email" },
      { key: "github", label: "GitHub URL" },
      { key: "x", label: "X URL" },
      { key: "instagram", label: "Instagram URL" },
      { key: "rss", label: "RSS path" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const t = useTranslations();
  const router = useRouter();
  const [values, setValues] = useState<SiteSettings>(settings);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveSettings({ ...values });
          if (!result.ok) {
            setNotice({ tone: "error", text: result.error ?? "Could not save." });
            return;
          }
          setNotice({ tone: "success", text: "Settings saved and revalidated." });
          router.refresh();
        });
      }}
    >
      {notice && (
        <div className="mb-4">
          <InlineNotice tone={notice.tone}>{t(notice.text)}</InlineNotice>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {GROUPS.map((group) => (
          <section key={t(group.title)} className="min-w-0 rounded-lg border border-line/[0.09] bg-card p-4 sm:p-5">
            <h2 className="border-b border-line/[0.08] pb-2.5 text-base font-semibold text-fg">
              {t(group.title)}
            </h2>
            <div className="mt-4 space-y-3">
              {group.fields.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1.5 flex flex-wrap items-baseline justify-between gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
                    {t(field.label)}
                    {field.hint && (
                      <span className="normal-case tracking-normal text-faint/70">
                        {t(field.hint)}
                      </span>
                    )}
                  </span>
                  {field.area ? (
                    <textarea
                      value={values[field.key]}
                      onChange={(event) =>
                        setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                      rows={3}
                      className="field resize-none text-[12px]"
                    />
                  ) : (
                    <input
                      value={values[field.key]}
                      onChange={(event) =>
                        setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                      className="field h-8 text-[12px]"
                    />
                  )}
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-4 rounded-lg border border-line/[0.09] bg-card p-4 sm:p-5">
        <h2 className="border-b border-line/[0.08] pb-2.5 text-base font-semibold text-fg">
          {t("Appearance")}
        </h2>
        <label className="mt-4 block max-w-sm">
          <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
            {t("Markdown heading colors")}
          </span>
          <select
            name="markdownHeadingColors"
            value={values.markdownHeadingColors}
            onChange={(event) => {
              const markdownHeadingColors = event.target.value === "colorful" ? "colorful" : "default";
              setValues((prev) => ({ ...prev, markdownHeadingColors }));
            }}
            className="field h-8 text-[12px]"
          >
            <option value="default">{t("Default (body text color)")}</option>
            <option value="colorful">{t("Color by heading level (H1–H6)")}</option>
          </select>
        </label>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line/[0.08] pt-4">
        <button type="submit" disabled={pending} className="btn btn-primary h-8 text-[11.5px]">
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          {t("Save settings")}
        </button>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
          {t("Changes apply to every page immediately")}
        </span>
      </div>
    </form>
  );
}
