import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";

import { DangerButton, StatusPill } from "@/components/admin/bits";
import { Pagination } from "@/components/blog/pagination";
import { deletePost } from "@/lib/actions/posts";
import { listPostsForAdmin } from "@/lib/db/queries";
import { formatDate } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Articles") };
}

const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
];

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const t = await getTranslations();
  const sp = await searchParams;
  const read = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const q = read("q") ?? "";
  const statusParam = read("status") ?? "all";
  const status = ["published", "draft", "all"].includes(statusParam)
    ? (statusParam as "published" | "draft" | "all")
    : "all";
  const page = Math.max(1, Number(read("page") ?? 1) || 1);

  const result = await listPostsForAdmin({ q, status, page, perPage: 20 });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="admin-title">
            {t("Articles")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t.count(result.total, "article")}
          </p>
        </div>
        <Link href="/admin/posts/new" className="btn btn-primary min-h-10">
          <Plus className="h-3.5 w-3.5" />
          {t("New article")}
        </Link>
      </div>

      <form className="mt-6 flex flex-wrap items-center gap-2" action="/admin/posts">
        <label className="relative flex w-full min-w-0 items-center sm:w-auto">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-faint" />
          <input
            name="q"
            defaultValue={q}
            placeholder={t("Search titles and content…")}
            className="search-field h-11 w-full sm:w-[17rem] rounded-[3px] border border-line/10 bg-transparent pl-8 pr-2 text-[12px] text-fg outline-none transition-colors placeholder:text-faint focus:border-accent/40"
          />
        </label>

        <div className="flex items-center overflow-hidden rounded-[3px] border border-line/10">
          {STATUSES.map((item) => (
            <label
              key={item.value}
              className="cursor-pointer"
              title={`Show ${item.label.toLowerCase()}`}
            >
              <input
                type="radio"
                name="status"
                value={item.value}
                defaultChecked={status === item.value}
                className="peer sr-only"
              />
              <span className="block min-h-10 px-2.5 font-mono text-[9px] uppercase leading-10 tracking-[0.1em] text-faint transition-colors peer-checked:bg-line/[0.08] peer-checked:text-fg hover:text-fg">
                {t(item.label)}
              </span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="h-10 rounded-md border border-line/12 px-2.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted transition-colors hover:text-fg"
        >
          {t("Apply")}
        </button>
        {(q || status !== "all") && (
          <Link
            href="/admin/posts"
            className="font-mono text-[9px] uppercase tracking-[0.1em] text-faint hover:text-fg"
          >
            {t("Reset")}
          </Link>
        )}
      </form>

      <div className="admin-table-wrap mt-5 rounded-lg border border-line/[0.08]">
        <table className="admin-table admin-posts w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-line/[0.08] bg-elev/40">
              <th className="label px-3 py-2.5 font-normal">{t("Article")}</th>
              <th className="label admin-field w-[7.5rem] px-3 py-2.5 font-normal">
                {t("Field")}
              </th>
              <th className="label admin-state w-[7.75rem] px-3 py-2.5 font-normal">
                {t("Status")}
              </th>
              <th className="label admin-date w-[7.75rem] px-3 py-2.5 font-normal">
                {t("Updated")}
              </th>
              <th className="label admin-actions w-[12rem] px-3 py-2.5 text-right font-normal">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((post) => (
              <tr
                key={post.id}
                className="group border-b border-line/[0.06] last:border-0 hover:bg-line/[0.02]"
              >
                <td className="overflow-hidden px-3 py-3">
                  <Link
                    href={`/admin/posts/${post.id}`}
                    className="block break-words text-sm font-medium text-fg transition-colors group-hover:text-accent"
                  >
                    {post.title || t("Untitled")}
                  </Link>
                  <span className="mt-0.5 block truncate font-mono text-[9px] text-faint">
                    /blog/{post.slug}
                  </span>
                  <div className="admin-inline-state mt-1.5"><StatusPill status={post.status} /></div>
                </td>
                <td className="admin-field truncate px-3 py-3 font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                  {post.category ? t(post.category.name) : "—"}
                </td>
                <td className="admin-state px-3 py-3">
                  <StatusPill status={post.status} />
                </td>
                <td className="admin-date whitespace-nowrap px-3 py-3 font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                  {formatDate(post.updated_at, t.language)}
                </td>
                <td className="admin-actions px-3 py-3">
                  <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted transition-colors hover:text-fg"
                    >
                      {t("Edit")}
                    </Link>
                    {post.status === "published" && (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        className="font-mono text-[9px] uppercase tracking-[0.1em] text-faint transition-colors hover:text-fg"
                      >
                        {t("View")}
                      </Link>
                    )}
                    <DangerButton
                      action={deletePost.bind(null, post.id)}
                      successMessage="Article deleted."
                      label={t("Delete")}
                      confirmLabel={t("Confirm")}
                      icon={false}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {result.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-12 text-center">
                  <p className="text-[12.5px] text-muted">
                    {t("No articles match this filter.")}
                  </p>
                  <Link
                    href="/admin/posts/new"
                    className="mt-2 inline-block font-mono text-[9px] uppercase tracking-[0.12em] text-accent"
                  >
                    {t("Write a new one")}
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        params={{ q, status }}
        basePath="/admin/posts"
      />
    </div>
  );
}
