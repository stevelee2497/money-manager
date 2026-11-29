import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { badRequest, fieldError, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, idParam, isoDate, parseBody, required, transactionType } from "../../lib/validate";
import type { TxRow } from "./index";

const updateSchema = z.object({ walletId: required("WalletId").nullish(), amount: amount.nullish(), type: transactionType.nullish(), date: isoDate("Date").nullish(), note: z.string().nullish(), categoryId: required("CategoryId").nullish() });

export const updateTransaction = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const userId = c.get("userId");
  const tx = await first<Pick<TxRow, "wallet_id" | "category_id" | "amount" | "type" | "date" | "note" | "is_transfer">>(c.env.DB, "SELECT wallet_id, category_id, amount, type, date, note, is_transfer FROM transactions WHERE id = ? AND user_id = ?", id, userId);
  if (!tx) throw notFound();
  if (tx.is_transfer) throw badRequest("Transfer transactions cannot be edited directly. Delete the transfer instead.");
  if (body.walletId && !(await first(c.env.DB, "SELECT 1 AS x FROM wallets WHERE id = ? AND user_id = ?", body.walletId, userId))) throw fieldError("walletId", "Wallet not found.");
  if (body.categoryId && !(await first(c.env.DB, "SELECT 1 AS x FROM categories WHERE id = ? AND (is_system = 1 OR user_id = ?)", body.categoryId, userId))) throw fieldError("categoryId", "Category not found.");
  await run(c.env.DB, "UPDATE transactions SET wallet_id = ?, category_id = ?, amount = ?, type = ?, date = ?, note = ?, updated_at = ? WHERE id = ?", body.walletId ?? tx.wallet_id, body.categoryId ?? tx.category_id, body.amount ?? tx.amount, body.type ?? tx.type, body.date ?? tx.date, body.note ?? tx.note, now(), id);
  return ok(c, { id });
};
