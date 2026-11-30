import { first } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { WalletRow } from "./index";

const toWallet = (w: WalletRow) => ({ id: w.id, name: w.name, balance: w.balance, initialBalance: w.initial_balance, currency: w.currency, icon: w.icon });

const GET_WALLET = `
  SELECT w.id, w.name, w.initial_balance, w.currency, w.icon,
  w.initial_balance + COALESCE((SELECT SUM(CASE t.type WHEN 'Income' THEN t.amount ELSE -t.amount END) FROM transactions t WHERE t.wallet_id = w.id), 0) AS balance
  FROM wallets w
  WHERE w.user_id = @userId AND w.id = @id`;

export const getHandler = async (c: AppContext) => {
  const wallet = await first<WalletRow>(c.env.DB, GET_WALLET, { userId: c.get("userId"), id: c.req.param("id")! });
  if (!wallet) throw notFound();
  return ok(c, toWallet(wallet));
};
