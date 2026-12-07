import { z } from "zod";
import { all, first } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, paging, parseQuery, transactionType } from "../../lib/validate";
import type { TxRow } from "./index";

const toTransaction = (t: TxRow) => ({ id: t.id, amount: t.amount, type: t.type, date: t.date, note: t.note, walletId: t.wallet_id, walletName: t.wallet_name, categoryId: t.category_id, categoryName: t.category_name, isTransfer: !!t.is_transfer, transferId: t.transfer_id, fromWalletId: t.from_wallet_id, toWalletId: t.to_wallet_id });

const listSchema = paging(["Date", "Amount", "Type"], "Date").extend({ walletIds: z.array(z.string()).optional(), categoryIds: z.array(z.string()).optional(), type: transactionType.optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional(), exclude: z.enum(["Transfer"]).optional() });

const COUNT = `
  SELECT COUNT(*) AS n FROM transactions t
  WHERE t.user_id = @userId
    AND (@walletCount = 0 OR t.wallet_id IN (@walletIds))
    AND (@categoryCount = 0 OR t.category_id IN (@categoryIds))
    AND (@type IS NULL OR t.type = @type)
    AND (@dateFrom IS NULL OR t.date >= @dateFrom)
    AND (@dateTo IS NULL OR t.date <= @dateTo)
    AND (@excludeTransfers = 0 OR t.is_transfer = 0)`;

const LIST = `
  SELECT t.id, t.amount, t.type, t.date, t.note, t.wallet_id, w.name AS wallet_name, t.category_id, c.name AS category_name, t.is_transfer,
    tr.id AS transfer_id, tr.from_wallet_id, tr.to_wallet_id
  FROM transactions t JOIN wallets w ON w.id = t.wallet_id LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN transfers tr ON t.id IN (tr.from_transaction_id, tr.to_transaction_id)
  WHERE t.user_id = @userId
    AND (@walletCount = 0 OR t.wallet_id IN (@walletIds))
    AND (@categoryCount = 0 OR t.category_id IN (@categoryIds))
    AND (@type IS NULL OR t.type = @type)
    AND (@dateFrom IS NULL OR t.date >= @dateFrom)
    AND (@dateTo IS NULL OR t.date <= @dateTo)
    AND (@excludeTransfers = 0 OR t.is_transfer = 0)
  ORDER BY
    CASE WHEN @orderBy = 'Date' AND @asc = 1 THEN t.date END ASC,
    CASE WHEN @orderBy = 'Date' AND @asc = 0 THEN t.date END DESC,
    CASE WHEN @orderBy = 'Amount' AND @asc = 1 THEN t.amount END ASC,
    CASE WHEN @orderBy = 'Amount' AND @asc = 0 THEN t.amount END DESC,
    CASE WHEN @orderBy = 'Type' AND @asc = 1 THEN t.type END ASC,
    CASE WHEN @orderBy = 'Type' AND @asc = 0 THEN t.type END DESC,
    CASE WHEN @asc = 1 THEN t.created_at END ASC,
    CASE WHEN @asc = 0 THEN t.created_at END DESC,
    t.id
  LIMIT @limit OFFSET @offset`;

export const listHandler = async (c: AppContext) => {
  const q = parseQuery(c, listSchema);
  const params = {
    userId: c.get("userId"),
    walletCount: q.walletIds?.length ?? 0, walletIds: q.walletIds,
    categoryCount: q.categoryIds?.length ?? 0, categoryIds: q.categoryIds,
    type: q.type || null, dateFrom: q.dateFrom || null, dateTo: q.dateTo || null,
    excludeTransfers: q.exclude === "Transfer" ? 1 : 0,
    orderBy: q.orderBy, asc: q.order === "Asc" ? 1 : 0, limit: q.limit, offset: (q.page - 1) * q.limit,
  };
  const total = (await first<{ n: number }>(c.env.DB, COUNT, params))!.n;
  const rows = await all<TxRow>(c.env.DB, LIST, params);
  return ok(c, { items: rows.map(toTransaction), page: q.page, limit: q.limit, total });
};
