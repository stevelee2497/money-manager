import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters."), initialBalance: z.number().default(0), currency: required("Currency"), icon: z.string().nullish() });

const INSERT_WALLET = `
  INSERT INTO wallets (id, user_id, name, initial_balance, currency, icon, created_at)
  VALUES (@id, @userId, @name, @initialBalance, @currency, @icon, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, INSERT_WALLET, { id, userId: c.get("userId"), name: body.name, initialBalance: body.initialBalance, currency: body.currency, icon: body.icon, createdAt: now() });
  return ok(c, { id });
};
