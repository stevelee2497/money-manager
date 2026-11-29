import { z } from "zod";
import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseQuery, transactionType } from "../../lib/validate";
import type { CategoryRow } from "./index";

const listSchema = z.object({ type: transactionType.optional() });

const toCategory = (c: CategoryRow) => ({ id: c.id, userId: c.user_id, name: c.name, type: c.type, icon: c.icon, isSystem: !!c.is_system });

const LIST_CATEGORIES = `SELECT * FROM categories
  WHERE (is_system = 1 OR user_id = :userId) AND (:type IS NULL OR type = :type)
  ORDER BY name`;

export const listCategories = async (c: AppContext) => {
  const { type } = parseQuery(c, listSchema);
  const rows = await all<CategoryRow>(c.env.DB, LIST_CATEGORIES, { userId: c.get("userId"), type });
  return ok(c, rows.map(toCategory));
};
