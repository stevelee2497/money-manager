import { first, run } from "../../lib/db";
import { forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { IconRow } from "./index";

/** Loads an icon the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const icon = await first<IconRow>(db, "SELECT * FROM icons WHERE id = ?", id);
  if (!icon) throw notFound();
  if (icon.is_system) throw forbidden();
  if (icon.user_id !== userId) throw notFound();
  return icon;
};

export const deleteIcon = async (c: AppContext) => {
  const id = c.req.param("id")!;
  await findEditable(c.env.DB, id, c.get("userId"));
  await run(c.env.DB, "DELETE FROM icons WHERE id = ?", id);
  return ok(c, { success: true });
};
