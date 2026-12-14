"use server";

import { revalidatePath } from "next/cache";
import { assertUser } from "@/lib/auth";
import { batch, prepare, run } from "@/lib/db/client";
import { orderItems } from "@/lib/db/queries";

export async function saveOrder(scope: "home" | "articles" | "projects", before: string[], ids: string[]) {
  await assertUser();
  if (!["home", "articles", "projects"].includes(scope) ||
      !Array.isArray(ids) || !Array.isArray(before)) return false;

  const current = await orderItems(scope);
  const positions = new Map(current.map((item, i) => [item.id, i]));
  if (current.length !== ids.length || before.length !== ids.length ||
      new Set(ids).size !== ids.length || current.some((item, i) =>
        item.id !== before[i] || !positions.has(ids[i]) ||
        item.archived !== current[positions.get(ids[i])!].archived)) return false;

  if (scope === "projects") {
    await run(`UPDATE projects SET sort_order = ranks.key + 1
      FROM json_each(?) AS ranks WHERE projects.id = ranks.value`, [JSON.stringify(ids)]);
  } else {
    const json = JSON.stringify(scope === "home" ? ids.slice(0, 4) : ids);
    const changes = [prepare(
      `INSERT INTO settings(key,value,updated_at) VALUES(?,?,?)
       ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at`,
      ["order:" + scope, json, new Date().toISOString()],
    )];
    if (scope === "home") {
      changes.push(prepare(`UPDATE posts SET featured = (id IN (SELECT value FROM json_each(?)))
        WHERE status='published'`, [json]));
    }
    await batch(changes);
  }
  revalidatePath("/admin/order");
  revalidatePath(scope === "projects" ? "/admin/projects" : "/admin/posts");
  if (scope !== "articles") revalidatePath("/");
  if (scope !== "home") revalidatePath("/" + (scope === "articles" ? "blog" : scope));
  return (await orderItems(scope)).map(item => item.id);
}
