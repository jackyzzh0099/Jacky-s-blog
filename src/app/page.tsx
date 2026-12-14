import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ActivityFeed } from "@/components/home/activity-feed";
import { CategoryGrid } from "@/components/home/category-grid";
import { Hero } from "@/components/home/hero";
import { PostCard } from "@/components/blog/post-card";
import { ProjectCard } from "@/components/projects/project-card";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import {
  getSiteStats,
  listCategoriesWithCounts,
  listFeaturedPosts,
  listProjects,
  listRecentActivity,
} from "@/lib/db/queries";
import { getSiteSettings } from "@/lib/site";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const t = await getTranslations();
  const [stats, featured, categories, projectList, activity, site] = await Promise.all([
    getSiteStats(),
    listFeaturedPosts(4),
    listCategoriesWithCounts(),
    listProjects(),
    listRecentActivity(6),
    getSiteSettings(),
  ]);

  const projects = projectList.filter(project => project.status !== "archived").slice(0, 2);

  const [lead, ...rest] = featured;
  const dossier = [
    { label: "Author", value: site.author },
    { label: "Role", value: site.role },
    { label: "Location", value: site.location },
  ];

  return (
    <div className="home-page">
      <Hero
        articles={stats.posts}
        projects={stats.projects}
        categories={categories}
        lastUpdated={stats.lastUpdated}
        tagline={site.tagline}
        description={site.description}
      />

      {/* ── Featured writing ─────────────────────────────────────────────── */}
      <section className="container-page content-section">
        <Reveal>
          <SectionHeading
            title={t("Selected articles")}
            description={t("Highlights from the archive.")}
            action={{ href: "/blog", label: t("All writing") }}
          />
        </Reveal>

        {lead && (
          <div className={rest.length > 0 ? "feature-layout mt-9" : "mt-9 max-w-4xl"}>
            <Reveal className="min-w-0">
              <PostCard post={lead} variant="lead" />
            </Reveal>
            {rest.length > 0 && (
              <div className="writing-notes min-w-0">
                {rest.map((post, index) => (
                  <Reveal key={post.id} delay={index * 80}>
                    <PostCard post={post} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        )}

        {!lead && (
          <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
            {t("No published articles yet.")}
          </p>
        )}
      </section>

      {/* ── Fields ───────────────────────────────────────────────────────── */}
      <section className="container-page content-section">
        <Reveal>
          <SectionHeading
            title={t("What this site covers")}
            description={t("Browse the subjects covered in my notes and experiments.")}
          />
        </Reveal>
        <Reveal className="mt-9" delay={60}>
          <div id="topics" className="scroll-mt-24"><CategoryGrid categories={categories} /></div>
        </Reveal>
      </section>

      {/* ── Projects ─────────────────────────────────────────────────────── */}
      <section className="container-page content-section">
        <Reveal>
          <SectionHeading
            title={t("Selected projects")}
            description={t("Small, sharp tools built to answer a specific question. Source and notes are public where possible.")}
            action={{ href: "/projects", label: t("All projects") }}
          />
        </Reveal>
        <div className="project-gallery mt-8">
          {projects.map((project, index) => (
            <Reveal key={project.id} delay={index * 80}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Activity ─────────────────────────────────────────────────────── */}
      <section className="container-page content-section">
        <div className="grid gap-6 md:grid-cols-12 lg:gap-10">
          <div className="md:col-span-4">
            <Reveal>
              <SectionHeading
                title={t("Recent activity")}
                description={t("New articles and project updates, newest first.")}
              />
            </Reveal>
          </div>
          <div className="md:col-span-8">
            <Reveal delay={80}>
              <ActivityFeed entries={activity} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────────────────── */}
      <section className="container-page content-section">
        <Reveal>
          <SectionHeading
            title={t("About")}
            action={{ href: "/about", label: t("Full dossier") }}
          />
        </Reveal>

        <div className="mt-9 grid gap-10 md:grid-cols-12 md:gap-14">
          <Reveal className="md:col-span-4" delay={60}>
            <dl className="space-y-4 border-l border-line/[0.1] pl-5">
              {dossier.map((row) => (
                <div key={t(row.label)}>
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint">
                    {t(row.label)}
                  </dt>
                  <dd className="mt-1 text-[13px] text-fg/90">{t(row.value)}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal className="md:col-span-8" delay={120}>
            <p className="whitespace-pre-line text-balance max-w-[54ch] text-[19px] leading-[1.55] tracking-tight text-fg md:text-[21px]">
              {site.name}
            </p>
            <p className="mt-5 text-balance max-w-[58ch] text-[13.5px] leading-[1.8] text-muted">
              {t(site.description)}
            </p>
            <Link
              href="/about"
              className="group mt-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fg"
            >
              <span className="link-line">{t("Read the full dossier")}</span>
              <ArrowUpRight
                className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px"
                strokeWidth={1.8}
              />
            </Link>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
