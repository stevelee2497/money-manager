import { z } from "zod";
import { first, newId, now, run } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, isoDate, parseBody, required, transactionType } from "../../lib/validate";

const createSchema = z.object({ walletId: required("WalletId"), amount, type: transactionType, date: isoDate("Date"), note: z.string().nullish(), categoryId: required("CategoryId") });

export const createTransaction = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const userId = c.get("userId");
  if (!(await first(c.env.DB, "SELECT 1 AS x FROM wallets WHERE id = ? AND user_id = ?", body.walletId, userId))) throw fieldError("walletId", "Wallet not found.");
  if (!(await first(c.env.DB, "SELECT 1 AS x FROM categories WHERE id = ? AND (is_system = 1 OR user_id = ?)", body.categoryId, userId))) throw fieldError("categoryId", "Category not found.");
  const id = newId();
  await run(c.env.DB, "INSERT INTO transactions (id, user_id, wallet_id, category_id, amount, type, date, note, is_transfer, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)", id, userId, body.walletId, body.categoryId, body.amount, body.type, body.date, body.note ?? null, now());
  return ok(c, { id });
};
