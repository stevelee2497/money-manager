import { first, stmt } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { TransferRow } from "./index";

export const deleteTransfer = async (c: AppContext) => {
  const id = c.req.param("id")!;
  const transfer = await first<Pick<TransferRow, "from_transaction_id" | "to_transaction_id">>(c.env.DB, "SELECT from_transaction_id, to_transaction_id FROM transfers WHERE id = ? AND user_id = ?", id, c.get("userId"));
  if (!transfer) throw notFound();
  await c.env.DB.batch([stmt(c.env.DB, "DELETE FROM transactions WHERE id IN (?, ?)", transfer.from_transaction_id, transfer.to_transaction_id), stmt(c.env.DB, "DELETE FROM transfers WHERE id = ?", id)]);
  return ok(c, { success: true });
};
