import { z } from "zod";
import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, parseQuery } from "../../lib/validate";

const summarySchema = z.object({ walletIds: z.array(z.string()).optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional() });

const SUMMARY = `SELECT t.category_id, c.name AS category_name, t.type, SUM(t.amount) AS total
  FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
  WHERE t.user_id = :userId
    AND t.is_transfer = 0
    AND (:walletCount = 0 OR t.wallet_id IN (:walletIds))
    AND (:dateFrom IS NULL OR t.date >= :dateFrom)
    AND (:dateTo IS NULL OR t.date <= :dateTo)
  GROUP BY t.category_id, c.name, t.type`;

export const summarizeTransactions = async (c: AppContext) => {
  const q = parseQuery(c, summarySchema, ["walletIds"]);
  const rows = await all<{ category_id: string | null; category_name: string | null; type: string; total: number }>(c.env.DB, SUMMARY, { userId: c.get("userId"), walletCount: q.walletIds?.length ?? 0, walletIds: q.walletIds, dateFrom: q.dateFrom || null, dateTo: q.dateTo || null });
  const sum = (type: string) => rows.filter((r) => r.type === type).reduce((s, r) => s + r.total, 0);
  const [totalIncome, totalExpense] = [sum("Income"), sum("Expense")];
  return ok(c, { totalIncome, totalExpense, netBalance: totalIncome - totalExpense, byCategory: rows.map((r) => ({ categoryId: r.category_id, categoryName: r.category_name, type: r.type, total: r.total })) });
};
