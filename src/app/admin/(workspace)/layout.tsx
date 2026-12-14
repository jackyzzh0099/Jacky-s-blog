import { getTranslations } from "@/lib/i18n/server";
import { requireUser } from "@/lib/auth";
import { AdminShell } from "@/components/admin/shell";
import { getSiteSettings } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations();
  const title = t("Workspace");
  return { title: { default: title, template: "%s — " + title }, robots: { index: false, follow: false } };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const site = await getSiteSettings();

  return (
    <AdminShell
      user={{ name: user.name, email: user.email }}
      siteName={site.shortName}
    >
      {children}
    </AdminShell>
  );
}
