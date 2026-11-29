import { first, stmt } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

export const deleteWallet = async (c: AppContext) => {
  const id = c.req.param("id")!;
  if (!(await first(c.env.DB, "SELECT 1 AS x FROM wallets WHERE id = ? AND user_id = ?", id, c.get("userId")))) throw notFound();
  const legs = "SELECT from_transaction_id FROM transfers WHERE from_wallet_id = ? OR to_wallet_id = ? UNION SELECT to_transaction_id FROM transfers WHERE from_wallet_id = ? OR to_wallet_id = ?";
  await c.env.DB.batch([stmt(c.env.DB, `DELETE FROM transactions WHERE id IN (${legs})`, id, id, id, id), stmt(c.env.DB, "DELETE FROM wallets WHERE id = ?", id)]);
  return ok(c, { success: true });
};
