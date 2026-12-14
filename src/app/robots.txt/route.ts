import { getAbsoluteUrl } from "@/lib/absolute-url";

export const dynamic = "force-dynamic";

export async function GET() {
  const absoluteUrl = await getAbsoluteUrl();
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /api/

Sitemap: ${absoluteUrl("/sitemap.xml")}
Host: ${absoluteUrl("/")}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
