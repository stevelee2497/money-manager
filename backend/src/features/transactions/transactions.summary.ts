import { z } from "zod";
import { all, placeholders } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, parseQuery } from "../../lib/validate";

const summarySchema = z.object({ walletIds: z.array(z.string()).optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional() });

export const summarizeTransactions = async (c: AppContext) => {
  const q = parseQuery(c, summarySchema, ["walletIds"]);
  const clauses = ["t.user_id = ?", "t.is_transfer = 0"];
  const params: unknown[] = [c.get("userId")];
  const add = (clause: string, ...values: unknown[]) => { clauses.push(clause); params.push(...values); };
  if (q.walletIds?.length) add(`t.wallet_id IN (${placeholders(q.walletIds)})`, ...q.walletIds);
  if (q.dateFrom) add("t.date >= ?", q.dateFrom);
  if (q.dateTo) add("t.date <= ?", q.dateTo);
  const rows = await all<{ category_id: string | null; category_name: string | null; type: string; total: number }>(c.env.DB, `SELECT t.category_id, c.name AS category_name, t.type, SUM(t.amount) AS total FROM transactions t LEFT JOIN categories c ON c.id = t.category_id WHERE ${clauses.join(" AND ")} GROUP BY t.category_id, c.name, t.type`, ...params);
  const sum = (type: string) => rows.filter((r) => r.type === type).reduce((s, r) => s + r.total, 0);
  const [totalIncome, totalExpense] = [sum("Income"), sum("Expense")];
  return ok(c, { totalIncome, totalExpense, netBalance: totalIncome - totalExpense, byCategory: rows.map((r) => ({ categoryId: r.category_id, categoryName: r.category_name, type: r.type, total: r.total })) });
};
