import { z } from "zod";
import { first, now, stmt } from "../../lib/db";
import { fieldError, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { amount, idParam, isoDate, parseBody, required } from "../../lib/validate";
import type { TransferRow } from "./index";

const updateSchema = z.object({ fromWalletId: required("FromWalletId"), toWalletId: required("ToWalletId"), amount, date: isoDate("Date"), note: z.string().nullish() });

const FIND_TRANSFER = "SELECT from_transaction_id, to_transaction_id FROM transfers WHERE id = @id AND user_id = @userId";

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const UPDATE_LEG = `
  UPDATE transactions
  SET wallet_id = @walletId, amount = @amount, date = @date, note = @note, updated_at = @updatedAt
  WHERE id = @id`;

const UPDATE_TRANSFER = `
  UPDATE transfers
  SET from_wallet_id = @fromWalletId, to_wallet_id = @toWalletId, amount = @amount, date = @date, note = @note, updated_at = @updatedAt
  WHERE id = @id`;

export const updateHandler = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const userId = c.get("userId");
  const transfer = await first<Pick<TransferRow, "from_transaction_id" | "to_transaction_id">>(c.env.DB, FIND_TRANSFER, { id, userId });
  if (!transfer) throw notFound();
  if (body.fromWalletId === body.toWalletId) throw fieldError("toWalletId", "Source and destination wallets must be different.");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.fromWalletId, userId }))) throw fieldError("fromWalletId", "Source wallet not found.");
  if (!(await first(c.env.DB, WALLET_EXISTS, { id: body.toWalletId, userId }))) throw fieldError("toWalletId", "Destination wallet not found.");
  const updatedAt = now();
  const updateLeg = (legId: string, walletId: string) => stmt(c.env.DB, UPDATE_LEG, { id: legId, walletId, amount: body.amount, date: body.date, note: body.note, updatedAt });
  await c.env.DB.batch([
    updateLeg(transfer.from_transaction_id, body.fromWalletId),
    updateLeg(transfer.to_transaction_id, body.toWalletId),
    stmt(c.env.DB, UPDATE_TRANSFER, { id, fromWalletId: body.fromWalletId, toWalletId: body.toWalletId, amount: body.amount, date: body.date, note: body.note, updatedAt }),
  ]);
  return ok(c, { id });
};
