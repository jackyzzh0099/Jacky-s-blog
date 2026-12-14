import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { FieldTicker } from "./field-ticker";
import { Instrument } from "./instrument";
import { PointerGrid } from "@/components/site/pointer-grid";
import { Eyebrow } from "@/components/site/section-heading";
import type { CategoryWithCount } from "@/lib/db/types";
import { getTranslations } from "@/lib/i18n/server";

export async function Hero({
  articles,
  projects,
  categories,
  lastUpdated,
  tagline,
  description,
}: {
  articles: number;
  projects: number;
  categories: CategoryWithCount[];
  lastUpdated: string | null;
  tagline: string;
  description: string;
}) {
  const t = await getTranslations();
  const stats = [
    { id: "articles", label: "Articles", value: articles },
    { id: "projects", label: "Projects", value: projects },
    { id: "fields", label: "Fields", value: categories.length },
  ];
  const fields = categories.map(({ id, slug, name, postCount }) => ({ id, slug, label: name, value: postCount }));

  return (
    <section className="home-hero relative isolate">
      <div className="container-page home-hero-layout relative isolate">
        <PointerGrid mobileContentSelector=".home-hero-copy > :not(.home-hero-actions), .home-hero-actions > a" />
        <div className="home-hero-copy min-w-0" data-grid-dim>
          <Eyebrow className="text-muted">{t("Personal technical archive")}</Eyebrow>
          <h1 className="home-hero-title [overflow-wrap:anywhere] mt-6 font-semibold sm:mt-8">
            {t(tagline)}
          </h1>
          <p className="home-hero-lede whitespace-pre-line mt-5 max-w-[49ch] text-pretty text-[clamp(0.9375rem,1.35vw,1.125rem)] leading-relaxed text-muted sm:mt-7">
            {t(description)}
          </p>
          <div className="home-hero-actions mt-7 flex flex-wrap items-center gap-3 sm:mt-9">
            <Link href="/blog" className="btn btn-primary group min-h-11">
              {t("Read articles")}
              <ArrowRight className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
            </Link>
            <Link href="/projects" className="btn btn-ghost group min-h-11">
              {t("View projects")}
              <ArrowUpRight className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </div>
          <dl className="home-hero-stats mt-8 grid max-w-[28rem] grid-cols-3 gap-3 border-t border-line/[0.12] py-3.5 sm:mt-10 sm:py-4">
            {stats.map((stat) => (
              <div key={t(stat.label)}>
                <dt className="label tracking-[0.13em]">{t(stat.label)}</dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular-nums tracking-tight sm:text-2xl">
                  {String(stat.value).padStart(2, "0")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Instrument articles={articles} projects={projects} lastUpdated={lastUpdated} fields={fields} />
      </div>
      <FieldTicker entries={[...stats, ...fields]} />
    </section>
  );
}
