import { first, stmt } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { TransferRow } from "./index";

const FIND_TRANSFER = "SELECT from_transaction_id, to_transaction_id FROM transfers WHERE id = @id AND user_id = @userId";

const DELETE_LEGS = "DELETE FROM transactions WHERE id IN (@fromTransactionId, @toTransactionId)";

const DELETE_TRANSFER = "DELETE FROM transfers WHERE id = @id";

export const deleteTransfer = async (c: AppContext) => {
  const id = c.req.param("id")!;
  const transfer = await first<Pick<TransferRow, "from_transaction_id" | "to_transaction_id">>(c.env.DB, FIND_TRANSFER, { id, userId: c.get("userId") });
  if (!transfer) throw notFound();
  await c.env.DB.batch([stmt(c.env.DB, DELETE_LEGS, { fromTransactionId: transfer.from_transaction_id, toTransactionId: transfer.to_transaction_id }), stmt(c.env.DB, DELETE_TRANSFER, { id })]);
  return ok(c, { success: true });
};
