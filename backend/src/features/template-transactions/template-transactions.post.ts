import { z } from "zod";
import { first, newId, now, run } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, parseBody, required, transactionType } from "../../lib/validate";

const createSchema = z.object({ walletId: required("WalletId"), categoryId: required("CategoryId"), amount, type: transactionType, note: z.string().nullish() });

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const CATEGORY_USABLE = "SELECT 1 AS x FROM categories WHERE id = @id AND (is_system = 1 OR user_id = @userId)";

const INSERT_TEMPLATE = `
  INSERT INTO template_transactions (id, user_id, wallet_id, category_id, amount, type, note, created_at)
  VALUES (@id, @userId, @walletId, @categoryId, @amount, @type, @note, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const userId = c.get("userId");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.walletId, userId }))) throw fieldError("walletId", "Wallet not found.");
  if (!(await first(c.env.DB, CATEGORY_USABLE, { id: body.categoryId, userId }))) throw fieldError("categoryId", "Category not found.");
  const id = newId();
  await run(c.env.DB, INSERT_TEMPLATE, { id, userId, walletId: body.walletId, categoryId: body.categoryId, amount: body.amount, type: body.type, note: body.note, createdAt: now() });
  return ok(c, { id });
};
