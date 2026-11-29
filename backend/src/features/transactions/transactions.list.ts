import { z } from "zod";
import { all, first, placeholders } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, paging, parseQuery, transactionType } from "../../lib/validate";
import type { TxRow } from "./index";

const SELECT = `SELECT t.id, t.amount, t.type, t.date, t.note, t.wallet_id, w.name AS wallet_name, t.category_id, c.name AS category_name, t.is_transfer
  FROM transactions t JOIN wallets w ON w.id = t.wallet_id LEFT JOIN categories c ON c.id = t.category_id`;

const toTransaction = (t: TxRow) => ({ id: t.id, amount: t.amount, type: t.type, date: t.date, note: t.note, walletId: t.wallet_id, walletName: t.wallet_name, categoryId: t.category_id, categoryName: t.category_name, isTransfer: !!t.is_transfer });

const ORDER_COLUMNS = { Date: "t.date", Amount: "t.amount", Type: "t.type" } as const;

const listSchema = paging(["Date", "Amount", "Type"], "Date").extend({ walletIds: z.array(z.string()).optional(), categoryIds: z.array(z.string()).optional(), type: transactionType.optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional(), exclude: z.enum(["Transfer"]).optional() });

export const listTransactions = async (c: AppContext) => {
  const q = parseQuery(c, listSchema, ["walletIds", "categoryIds"]);
  const clauses = ["t.user_id = ?"];
  const params: unknown[] = [c.get("userId")];
  const add = (clause: string, ...values: unknown[]) => { clauses.push(clause); params.push(...values); };
  if (q.walletIds?.length) add(`t.wallet_id IN (${placeholders(q.walletIds)})`, ...q.walletIds);
  if (q.categoryIds?.length) add(`t.category_id IN (${placeholders(q.categoryIds)})`, ...q.categoryIds);
  if (q.type) add("t.type = ?", q.type);
  if (q.dateFrom) add("t.date >= ?", q.dateFrom);
  if (q.dateTo) add("t.date <= ?", q.dateTo);
  if (q.exclude === "Transfer") add("t.is_transfer = 0");
  const where = clauses.join(" AND ");
  const total = (await first<{ n: number }>(c.env.DB, `SELECT COUNT(*) AS n FROM transactions t WHERE ${where}`, ...params))!.n;
  const dir = q.order === "Asc" ? "ASC" : "DESC";
  const rows = await all<TxRow>(c.env.DB, `${SELECT} WHERE ${where} ORDER BY ${ORDER_COLUMNS[q.orderBy]} ${dir}, t.created_at ${dir}, t.id LIMIT ? OFFSET ?`, ...params, q.limit, (q.page - 1) * q.limit);
  return ok(c, { items: rows.map(toTransaction), page: q.page, limit: q.limit, total });
};
