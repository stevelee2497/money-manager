import { first, stmt } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const DELETE_TRANSFER_LEGS = `
  DELETE FROM transactions WHERE id IN (
    SELECT from_transaction_id FROM transfers WHERE from_wallet_id = @id OR to_wallet_id = @id
    UNION
    SELECT to_transaction_id FROM transfers WHERE from_wallet_id = @id OR to_wallet_id = @id)`;

const DELETE_WALLET = "DELETE FROM wallets WHERE id = @id";

export const deleteHandler = async (c: AppContext) => {
  const id = c.req.param("id")!;
  if (!(await first(c.env.DB, WALLET_EXISTS, { id, userId: c.get("userId") }))) throw notFound();
  await c.env.DB.batch([stmt(c.env.DB, DELETE_TRANSFER_LEGS, { id }), stmt(c.env.DB, DELETE_WALLET, { id })]);
  return ok(c, { success: true });
};
