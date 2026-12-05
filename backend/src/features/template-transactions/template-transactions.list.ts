import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

type TemplateRow = { id: string; wallet_id: string; category_id: string; amount: number; type: string; note: string | null };

const LIST_TEMPLATES = `
  SELECT id, wallet_id, category_id, amount, type, note
  FROM template_transactions
  WHERE user_id = @userId
  ORDER BY created_at DESC, id DESC`;

export const listHandler = async (c: AppContext) => {
  const rows = await all<TemplateRow>(c.env.DB, LIST_TEMPLATES, { userId: c.get("userId") });
  return ok(c, rows.map((t) => ({ id: t.id, walletId: t.wallet_id, categoryId: t.category_id, amount: t.amount, type: t.type, note: t.note })));
};
