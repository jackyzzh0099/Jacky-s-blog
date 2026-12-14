import type { ReactNode } from "react";

import { Eyebrow } from "./section-heading";
import { PointerGrid } from "./pointer-grid";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  children,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "page-heading editorial-heading",
        className,
      )}
    >
      <PointerGrid />
      <Eyebrow>{eyebrow}</Eyebrow>
      <div className="mt-4 flex min-w-0 flex-wrap items-end justify-between gap-x-10 gap-y-4 sm:mt-6">
        <div className="min-w-0" data-grid-dim>
          <h1 className="editorial-title max-w-[21ch] font-semibold text-fg">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-[61ch] text-pretty text-[clamp(0.9375rem,1.2vw,1.0625rem)] leading-relaxed text-muted sm:mt-4">
              {description}
            </p>
          )}
        </div>
        {meta && (
          <div className="editorial-header-meta max-w-full break-words font-mono text-[11px] uppercase leading-relaxed tracking-[0.09em] text-muted">
            {meta}
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
