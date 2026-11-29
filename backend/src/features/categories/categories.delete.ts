import { first, run } from "../../lib/db";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { CategoryRow } from "./index";

/** Loads a category the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const category = await first<CategoryRow>(db, "SELECT * FROM categories WHERE id = ?", id);
  if (!category) throw notFound();
  if (category.is_system) throw forbidden();
  if (category.user_id !== userId) throw notFound();
  return category;
};

export const deleteCategory = async (c: AppContext) => {
  const id = c.req.param("id")!;
  await findEditable(c.env.DB, id, c.get("userId"));
  if (await first(c.env.DB, "SELECT 1 AS x FROM transactions WHERE category_id = ? LIMIT 1", id)) throw badRequest("Category is in use by transactions.");
  await run(c.env.DB, "DELETE FROM categories WHERE id = ?", id);
  return ok(c, { success: true });
};
