import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";
import type { IconRow } from "./index";

const updateSchema = z.object({ value: required("Value").nullish(), name: required("Name").max(100, "Name must be at most 100 characters.").nullish(), group: z.enum(["Wallet", "Category", "General"], { error: "Group is required." }).nullish(), sortOrder: z.number().int().nullish() });

/** Loads an icon the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const icon = await first<IconRow>(db, "SELECT * FROM icons WHERE id = ?", id);
  if (!icon) throw notFound();
  if (icon.is_system) throw forbidden();
  if (icon.user_id !== userId) throw notFound();
  return icon;
};

export const updateIcon = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const icon = await findEditable(c.env.DB, id, c.get("userId"));
  await run(c.env.DB, "UPDATE icons SET value = ?, name = ?, grp = ?, sort_order = ?, updated_at = ? WHERE id = ?", body.value ?? icon.value, body.name ?? icon.name, body.group ?? icon.grp, body.sortOrder ?? icon.sort_order, now(), id);
  return ok(c, { id });
};
