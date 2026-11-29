import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import type { WalletRow } from "./index";

const SELECT = `SELECT w.id, w.name, w.initial_balance, w.currency, w.icon,
  w.initial_balance + COALESCE((SELECT SUM(CASE t.type WHEN 'Income' THEN t.amount ELSE -t.amount END) FROM transactions t WHERE t.wallet_id = w.id), 0) AS balance
  FROM wallets w WHERE w.user_id = ?`;

const toWallet = (w: WalletRow) => ({ id: w.id, name: w.name, balance: w.balance, initialBalance: w.initial_balance, currency: w.currency, icon: w.icon });

export const listWallets = async (c: AppContext) => {
  const rows = await all<WalletRow>(c.env.DB, `${SELECT} ORDER BY w.created_at, w.id`, c.get("userId"));
  return ok(c, { wallets: rows.map(toWallet), totalBalance: rows.reduce((sum, w) => sum + w.balance, 0) });
};
