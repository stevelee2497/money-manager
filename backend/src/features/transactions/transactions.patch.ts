import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { badRequest, fieldError, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, idParam, isoDate, parseBody, required, transactionType } from "../../lib/validate";
import type { TxRow } from "./index";

const updateSchema = z.object({ walletId: required("WalletId").nullish(), amount: amount.nullish(), type: transactionType.nullish(), date: isoDate("Date").nullish(), note: z.string().nullish(), categoryId: required("CategoryId").nullish() });

const FIND_TRANSACTION = "SELECT wallet_id, category_id, amount, type, date, note, is_transfer FROM transactions WHERE id = @id AND user_id = @userId";

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const CATEGORY_USABLE = "SELECT 1 AS x FROM categories WHERE id = @id AND (is_system = 1 OR user_id = @userId)";

const UPDATE_TRANSACTION = `UPDATE transactions
  SET wallet_id = @walletId, category_id = @categoryId, amount = @amount, type = @type, date = @date, note = @note, updated_at = @updatedAt
  WHERE id = @id`;

export const updateTransaction = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const userId = c.get("userId");
  const tx = await first<Pick<TxRow, "wallet_id" | "category_id" | "amount" | "type" | "date" | "note" | "is_transfer">>(c.env.DB, FIND_TRANSACTION, { id, userId });
  if (!tx) throw notFound();
  if (tx.is_transfer) throw badRequest("Transfer transactions cannot be edited directly. Delete the transfer instead.");
  if (body.walletId && !(await first(c.env.DB, WALLET_EXISTS, { id: body.walletId, userId }))) throw fieldError("walletId", "Wallet not found.");
  if (body.categoryId && !(await first(c.env.DB, CATEGORY_USABLE, { id: body.categoryId, userId }))) throw fieldError("categoryId", "Category not found.");
  await run(c.env.DB, UPDATE_TRANSACTION, { walletId: body.walletId ?? tx.wallet_id, categoryId: body.categoryId ?? tx.category_id, amount: body.amount ?? tx.amount, type: body.type ?? tx.type, date: body.date ?? tx.date, note: body.note ?? tx.note, updatedAt: now(), id });
  return ok(c, { id });
};
