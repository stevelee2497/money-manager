import { z } from "zod";
import { all, first } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, paging, parseQuery } from "../../lib/validate";
import type { TransferRow } from "./index";

const toTransfer = (t: TransferRow) => ({ id: t.id, fromWalletId: t.from_wallet_id, fromWalletName: t.from_wallet_name, toWalletId: t.to_wallet_id, toWalletName: t.to_wallet_name, amount: t.amount, date: t.date, note: t.note });

const listSchema = paging(["Date", "Amount"], "Date").extend({ walletId: z.string().optional(), dateFrom: isoDate("DateFrom").optional(), dateTo: isoDate("DateTo").optional() });

const COUNT = `
  SELECT COUNT(*) AS n FROM transfers t
  WHERE t.user_id = @userId
    AND (@walletId IS NULL OR t.from_wallet_id = @walletId OR t.to_wallet_id = @walletId)
    AND (@dateFrom IS NULL OR t.date >= @dateFrom)
    AND (@dateTo IS NULL OR t.date <= @dateTo)`;

const LIST = `
  SELECT t.id, t.from_wallet_id, f.name AS from_wallet_name, t.to_wallet_id, w.name AS to_wallet_name, t.amount, t.date, t.note, t.from_transaction_id, t.to_transaction_id
  FROM transfers t JOIN wallets f ON f.id = t.from_wallet_id JOIN wallets w ON w.id = t.to_wallet_id
  WHERE t.user_id = @userId
    AND (@walletId IS NULL OR t.from_wallet_id = @walletId OR t.to_wallet_id = @walletId)
    AND (@dateFrom IS NULL OR t.date >= @dateFrom)
    AND (@dateTo IS NULL OR t.date <= @dateTo)
  ORDER BY
    CASE WHEN @orderBy = 'Date' AND @asc = 1 THEN t.date END ASC,
    CASE WHEN @orderBy = 'Date' AND @asc = 0 THEN t.date END DESC,
    CASE WHEN @orderBy = 'Amount' AND @asc = 1 THEN t.amount END ASC,
    CASE WHEN @orderBy = 'Amount' AND @asc = 0 THEN t.amount END DESC,
    CASE WHEN @asc = 1 THEN t.created_at END ASC,
    CASE WHEN @asc = 0 THEN t.created_at END DESC,
    t.id
  LIMIT @limit OFFSET @offset`;

export const listHandler = async (c: AppContext) => {
  const q = parseQuery(c, listSchema);
  const params = { userId: c.get("userId"), walletId: q.walletId || null, dateFrom: q.dateFrom || null, dateTo: q.dateTo || null, orderBy: q.orderBy, asc: q.order === "Asc" ? 1 : 0, limit: q.limit, offset: (q.page - 1) * q.limit };
  const total = (await first<{ n: number }>(c.env.DB, COUNT, params))!.n;
  const rows = await all<TransferRow>(c.env.DB, LIST, params);
  return ok(c, { items: rows.map(toTransfer), page: q.page, limit: q.limit, total });
};
