import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { forbidden, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";
import type { CategoryRow } from "./index";

const updateSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters.").nullish(), icon: z.string().nullish() });

const FIND_CATEGORY = "SELECT * FROM categories WHERE id = @id";

const UPDATE_CATEGORY = "UPDATE categories SET name = @name, icon = @icon, updated_at = @updatedAt WHERE id = @id";

/** Loads a category the user may modify: 404 if missing, 403 if system, 404 if owned by someone else. */
const findEditable = async (db: D1Database, id: string, userId: string) => {
  const category = await first<CategoryRow>(db, FIND_CATEGORY, { id });
  if (!category) throw notFound();
  if (category.is_system) throw forbidden();
  if (category.user_id !== userId) throw notFound();
  return category;
};

export const updateCategory = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const category = await findEditable(c.env.DB, id, c.get("userId"));
  await run(c.env.DB, UPDATE_CATEGORY, { name: body.name ?? category.name, icon: body.icon ?? category.icon, updatedAt: now(), id });
  return ok(c, { id });
};
