import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

const SUGGESTIONS = `
  SELECT category_id, note, amount, COUNT(*) AS count
  FROM transactions
  WHERE user_id = @userId
    AND is_transfer = 0
    AND category_id IS NOT NULL
  GROUP BY category_id, note, amount
  HAVING COUNT(*) >= 2
  ORDER BY count DESC, MAX(date) DESC, MAX(id) DESC
  LIMIT 3`;

export const suggestHandler = async (c: AppContext) => {
  const rows = await all<{ category_id: string; note: string | null; amount: number; count: number }>(c.env.DB, SUGGESTIONS, { userId: c.get("userId") });
  return ok(c, rows.map((r) => ({ categoryId: r.category_id, note: r.note, amount: r.amount, count: r.count })));
};
