import { first, run } from "../../lib/db";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { CategoryRow } from "./index";

const FIND_CATEGORY = "SELECT * FROM categories WHERE id = @id";

const CATEGORY_IN_USE = "SELECT 1 AS x FROM transactions WHERE category_id = @id LIMIT 1";

const DELETE_CATEGORY = "DELETE FROM categories WHERE id = @id";

/** Loads a category the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const category = await first<CategoryRow>(db, FIND_CATEGORY, { id });
  if (!category) throw notFound();
  if (category.is_system) throw forbidden();
  if (category.user_id !== userId) throw notFound();
  return category;
};

export const deleteCategory = async (c: AppContext) => {
  const id = c.req.param("id")!;
  await findEditable(c.env.DB, id, c.get("userId"));
  if (await first(c.env.DB, CATEGORY_IN_USE, { id })) throw badRequest("Category is in use by transactions.");
  await run(c.env.DB, DELETE_CATEGORY, { id });
  return ok(c, { success: true });
};
