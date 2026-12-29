import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";

import { MediaLibrary } from "@/components/admin/media-library";
import { listMedia } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Media") };
}

export default async function AdminMediaPage() {
  await requireUser();
  return <MediaLibrary initialItems={await listMedia()} />;
}
