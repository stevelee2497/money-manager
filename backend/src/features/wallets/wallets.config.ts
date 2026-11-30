import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";

const configSchema = z.object({ currency: required("Currency").max(10, "Currency must be at most 10 characters.") });

const WALLET_EXISTS = "SELECT 1 AS x FROM wallets WHERE id = @id AND user_id = @userId";

const UPDATE_CURRENCY = "UPDATE wallets SET currency = @currency, updated_at = @updatedAt WHERE id = @id";

export const configureHandler = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, configSchema);
  if (!(await first(c.env.DB, WALLET_EXISTS, { id, userId: c.get("userId") }))) throw notFound();
  await run(c.env.DB, UPDATE_CURRENCY, { currency: body.currency.toUpperCase(), updatedAt: now(), id });
  return ok(c, { id });
};
