import Link from "next/link";
import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line/20 bg-elev/50 px-4 py-[clamp(2.5rem,8vw,5rem)] text-center sm:px-8">
      <h2 className="max-w-full text-xl font-semibold tracking-tight">{title}</h2>
      {description && (
        <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
          {description}
        </p>
      )}
      {action && (
        <Link href={action.href} className="btn btn-ghost mt-6">
          {action.label}
        </Link>
      )}
      {children}
    </div>
  );
}
