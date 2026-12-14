import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

export function SectionHeading({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("border-t border-line/[0.09] pt-5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="min-w-0 text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight tracking-tight text-fg">
          {title}
        </h2>
        {action && (
          <Link
            href={action.href}
            className="group inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-fg"
          >
            {action.label}
            <ArrowUpRight
              className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px"
              strokeWidth={1.8}
            />
          </Link>
        )}
        {children}
      </div>
      {description && (
        <p className="mt-2 max-w-[58ch] text-pretty text-sm leading-relaxed text-muted sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-faint",
        className,
      )}
    >
      <span className="h-px w-6 shrink-0 bg-line/25" aria-hidden="true" />
      {children}
    </p>
  );
}
