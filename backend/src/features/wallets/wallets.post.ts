import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters."), initialBalance: z.number().default(0), currency: required("Currency"), icon: z.string().nullish() });

export const createWallet = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, "INSERT INTO wallets (id, user_id, name, initial_balance, currency, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, c.get("userId"), body.name, body.initialBalance, body.currency, body.icon ?? null, now());
  return ok(c, { id });
};
