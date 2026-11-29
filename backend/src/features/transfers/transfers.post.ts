import { z } from "zod";
import { first, newId, now, stmt } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, isoDate, parseBody, required } from "../../lib/validate";

const createSchema = z.object({ fromWalletId: required("FromWalletId"), toWalletId: required("ToWalletId"), amount, date: isoDate("Date"), note: z.string().nullish() });

const ownsWallet = async (db: D1Database, id: string, userId: string) => !!(await first(db, "SELECT 1 AS x FROM wallets WHERE id = ? AND user_id = ?", id, userId));

export const createTransfer = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const userId = c.get("userId");
  if (body.fromWalletId === body.toWalletId) throw fieldError("toWalletId", "Source and destination wallets must be different.");
  if (!(await ownsWallet(c.env.DB, body.fromWalletId, userId))) throw fieldError("fromWalletId", "Source wallet not found.");
  if (!(await ownsWallet(c.env.DB, body.toWalletId, userId))) throw fieldError("toWalletId", "Destination wallet not found.");
  const [id, fromTxId, toTxId, at] = [newId(), newId(), newId(), now()];
  const insertLeg = (txId: string, walletId: string, type: string) => stmt(c.env.DB, "INSERT INTO transactions (id, user_id, wallet_id, amount, type, date, note, is_transfer, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)", txId, userId, walletId, body.amount, type, body.date, body.note ?? null, at);
  await c.env.DB.batch([
    insertLeg(fromTxId, body.fromWalletId, "Expense"),
    insertLeg(toTxId, body.toWalletId, "Income"),
    stmt(c.env.DB, "INSERT INTO transfers (id, user_id, from_wallet_id, to_wallet_id, from_transaction_id, to_transaction_id, amount, date, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, userId, body.fromWalletId, body.toWalletId, fromTxId, toTxId, body.amount, body.date, body.note ?? null, at),
  ]);
  return ok(c, { id });
};
