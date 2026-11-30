import { first, run } from "../../lib/db";
import { forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { IconRow } from "./index";

const FIND_ICON = "SELECT * FROM icons WHERE id = @id";

const DELETE_ICON = "DELETE FROM icons WHERE id = @id";

/** Loads an icon the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const icon = await first<IconRow>(db, FIND_ICON, { id });
  if (!icon) throw notFound();
  if (icon.is_system) throw forbidden();
  if (icon.user_id !== userId) throw notFound();
  return icon;
};

export const deleteHandler = async (c: AppContext) => {
  const id = c.req.param("id")!;
  await findEditable(c.env.DB, id, c.get("userId"));
  await run(c.env.DB, DELETE_ICON, { id });
  return ok(c, { success: true });
};
