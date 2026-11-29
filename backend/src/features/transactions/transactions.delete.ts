import { first, run } from "../../lib/db";
import { badRequest, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { TxRow } from "./index";

export const deleteTransaction = async (c: AppContext) => {
  const id = c.req.param("id")!;
  const tx = await first<Pick<TxRow, "is_transfer">>(c.env.DB, "SELECT is_transfer FROM transactions WHERE id = ? AND user_id = ?", id, c.get("userId"));
  if (!tx) throw notFound();
  if (tx.is_transfer) throw badRequest("Transfer transactions cannot be deleted directly. Delete the transfer instead.");
  await run(c.env.DB, "DELETE FROM transactions WHERE id = ?", id);
  return ok(c, { success: true });
};
