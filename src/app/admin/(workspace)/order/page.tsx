import { requireUser } from "@/lib/auth";
import { orderItems } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";
import { OrderEditor } from "@/components/admin/order-editor";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Display order") };
}

export default async function OrderPage() {
  await requireUser();
  const [home, articles, projects] = await Promise.all([
    orderItems("home"), orderItems("articles"), orderItems("projects"),
  ]);
  return <OrderEditor initial={{ home, articles, projects }} />;
}
