import { first } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { TxRow } from "./index";

const toTransaction = (t: TxRow) => ({ id: t.id, amount: t.amount, type: t.type, date: t.date, note: t.note, walletId: t.wallet_id, walletName: t.wallet_name, categoryId: t.category_id, categoryName: t.category_name, isTransfer: !!t.is_transfer, transferId: t.transfer_id, fromWalletId: t.from_wallet_id, toWalletId: t.to_wallet_id });

const GET_TRANSACTION = `
  SELECT t.id, t.amount, t.type, t.date, t.note, t.wallet_id, w.name AS wallet_name, t.category_id, c.name AS category_name, t.is_transfer,
    tr.id AS transfer_id, tr.from_wallet_id, tr.to_wallet_id
  FROM transactions t JOIN wallets w ON w.id = t.wallet_id LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN transfers tr ON t.id IN (tr.from_transaction_id, tr.to_transaction_id)
  WHERE t.id = @id AND t.user_id = @userId`;

export const getHandler = async (c: AppContext) => {
  const tx = await first<TxRow>(c.env.DB, GET_TRANSACTION, { id: c.req.param("id")!, userId: c.get("userId") });
  if (!tx) throw notFound();
  return ok(c, toTransaction(tx));
};
