import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type { CategoryWithCount } from "@/lib/db/types";
import { getTranslations } from "@/lib/i18n/server";

export async function CategoryGrid({ categories }: { categories: CategoryWithCount[] }) {
  const t = await getTranslations();
  return (
    <ul className="field-index">
      {categories.map((category) => (
        <li key={category.id} className="min-w-0">
          <Link href={`/blog?category=${category.slug}`} className="field-index-link group">
            <div className="min-w-0">
              <h3 className="break-words pl-[1.375rem] text-lg font-medium tracking-tight text-fg">
                {t(category.name)}
              </h3>
              <p className="mt-1.5 max-w-[47ch] text-sm leading-relaxed text-muted">{t(category.description)}</p>
            </div>
            <span className="field-index-count font-mono text-[10px] tabular-nums text-muted">
              {t.count(category.postCount, "article")}
              <ArrowUpRight className="entry-arrow h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <span
              className="field-accent"
              style={category.accent ? { color: category.accent } : undefined}
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
