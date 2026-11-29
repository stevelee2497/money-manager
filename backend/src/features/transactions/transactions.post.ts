import { z } from "zod";
import { first, newId, now, run } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, isoDate, parseBody, required, transactionType } from "../../lib/validate";

const createSchema = z.object({ walletId: required("WalletId"), amount, type: transactionType, date: isoDate("Date"), note: z.string().nullish(), categoryId: required("CategoryId") });

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = :id AND user_id = :userId";

const CATEGORY_USABLE = "SELECT 1 AS x FROM categories WHERE id = :id AND (is_system = 1 OR user_id = :userId)";

const INSERT_TRANSACTION = `INSERT INTO transactions (id, user_id, wallet_id, category_id, amount, type, date, note, is_transfer, created_at)
  VALUES (:id, :userId, :walletId, :categoryId, :amount, :type, :date, :note, 0, :createdAt)`;

export const createTransaction = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const userId = c.get("userId");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.walletId, userId }))) throw fieldError("walletId", "Wallet not found.");
  if (!(await first(c.env.DB, CATEGORY_USABLE, { id: body.categoryId, userId }))) throw fieldError("categoryId", "Category not found.");
  const id = newId();
  await run(c.env.DB, INSERT_TRANSACTION, { id, userId, walletId: body.walletId, categoryId: body.categoryId, amount: body.amount, type: body.type, date: body.date, note: body.note, createdAt: now() });
  return ok(c, { id });
};
