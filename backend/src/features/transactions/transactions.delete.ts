import { first, run } from "../../lib/db";
import { badRequest, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { TxRow } from "./index";

const FIND_TRANSACTION = "SELECT is_transfer FROM transactions WHERE id = @id AND user_id = @userId";

const DELETE_TRANSACTION = "DELETE FROM transactions WHERE id = @id";

export const deleteTransaction = async (c: AppContext) => {
  const id = c.req.param("id")!;
  const tx = await first<Pick<TxRow, "is_transfer">>(c.env.DB, FIND_TRANSACTION, { id, userId: c.get("userId") });
  if (!tx) throw notFound();
  if (tx.is_transfer) throw badRequest("Transfer transactions cannot be deleted directly. Delete the transfer instead.");
  await run(c.env.DB, DELETE_TRANSACTION, { id });
  return ok(c, { success: true });
};
