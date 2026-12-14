import { getTranslations } from "@/lib/i18n/server";
export default async function Loading() {
  const t = await getTranslations();
  return (
    <div className="container-page flex min-h-[62svh] items-center justify-center">
      <div className="flex flex-col items-center gap-4" role="status">
        <span
          className="h-4 w-4 animate-spin rounded-full border border-line/20 border-t-accent"
          aria-hidden="true"
        />
        <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-faint">
          {t("Loading")}
        </span>
      </div>
    </div>
  );
}
