import { z } from "zod";
import { first, newId, now, stmt } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, isoDate, parseBody, required } from "../../lib/validate";

const createSchema = z.object({ fromWalletId: required("FromWalletId"), toWalletId: required("ToWalletId"), amount, date: isoDate("Date"), note: z.string().nullish() });

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const INSERT_LEG = `
  INSERT INTO transactions (id, user_id, wallet_id, amount, type, date, note, is_transfer, created_at)
  VALUES (@id, @userId, @walletId, @amount, @type, @date, @note, 1, @createdAt)`;

const INSERT_TRANSFER = `
  INSERT INTO transfers (id, user_id, from_wallet_id, to_wallet_id, from_transaction_id, to_transaction_id, amount, date, note, created_at)
  VALUES (@id, @userId, @fromWalletId, @toWalletId, @fromTransactionId, @toTransactionId, @amount, @date, @note, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const userId = c.get("userId");
  if (body.fromWalletId === body.toWalletId) throw fieldError("toWalletId", "Source and destination wallets must be different.");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.fromWalletId, userId }))) throw fieldError("fromWalletId", "Source wallet not found.");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.toWalletId, userId }))) throw fieldError("toWalletId", "Destination wallet not found.");
  const [id, fromTxId, toTxId, at] = [newId(), newId(), newId(), now()];
  const insertLeg = (txId: string, walletId: string, type: string) => stmt(c.env.DB, INSERT_LEG, { id: txId, userId, walletId, amount: body.amount, type, date: body.date, note: body.note, createdAt: at });
  await c.env.DB.batch([
    insertLeg(fromTxId, body.fromWalletId, "Expense"),
    insertLeg(toTxId, body.toWalletId, "Income"),
    stmt(c.env.DB, INSERT_TRANSFER, { id, userId, fromWalletId: body.fromWalletId, toWalletId: body.toWalletId, fromTransactionId: fromTxId, toTransactionId: toTxId, amount: body.amount, date: body.date, note: body.note, createdAt: at }),
  ]);
  return ok(c, { id });
};
