import { z } from "zod";
import { all, first } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, paging, parseQuery } from "../../lib/validate";
import type { TransferRow } from "./index";

const SELECT = `SELECT t.id, t.from_wallet_id, f.name AS from_wallet_name, t.to_wallet_id, w.name AS to_wallet_name, t.amount, t.date, t.note, t.from_transaction_id, t.to_transaction_id
  FROM transfers t JOIN wallets f ON f.id = t.from_wallet_id JOIN wallets w ON w.id = t.to_wallet_id`;

const toTransfer = (t: TransferRow) => ({ id: t.id, fromWalletId: t.from_wallet_id, fromWalletName: t.from_wallet_name, toWalletId: t.to_wallet_id, toWalletName: t.to_wallet_name, amount: t.amount, date: t.date, note: t.note });

const ORDER_COLUMNS = { Date: "t.date", Amount: "t.amount" } as const;

const listSchema = paging(["Date", "Amount"], "Date").extend({ walletId: z.string().optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional() });

export const listTransfers = async (c: AppContext) => {
  const q = parseQuery(c, listSchema);
  const clauses = ["t.user_id = ?"];
  const params: unknown[] = [c.get("userId")];
  if (q.walletId) { clauses.push("(t.from_wallet_id = ? OR t.to_wallet_id = ?)"); params.push(q.walletId, q.walletId); }
  if (q.dateFrom) { clauses.push("t.date >= ?"); params.push(q.dateFrom); }
  if (q.dateTo) { clauses.push("t.date <= ?"); params.push(q.dateTo); }
  const where = clauses.join(" AND ");
  const total = (await first<{ n: number }>(c.env.DB, `SELECT COUNT(*) AS n FROM transfers t WHERE ${where}`, ...params))!.n;
  const dir = q.order === "Asc" ? "ASC" : "DESC";
  const rows = await all<TransferRow>(c.env.DB, `${SELECT} WHERE ${where} ORDER BY ${ORDER_COLUMNS[q.orderBy]} ${dir}, t.created_at ${dir}, t.id LIMIT ? OFFSET ?`, ...params, q.limit, (q.page - 1) * q.limit);
  return ok(c, { items: rows.map(toTransfer), page: q.page, limit: q.limit, total });
};
