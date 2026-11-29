import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";

const configSchema = z.object({ currency: required("Currency").max(10, "Currency must be at most 10 characters.") });

export const configureWallet = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, configSchema);
  if (!(await first(c.env.DB, "SELECT 1 AS x FROM wallets WHERE id = ? AND user_id = ?", id, c.get("userId")))) throw notFound();
  await run(c.env.DB, "UPDATE wallets SET currency = ?, updated_at = ? WHERE id = ?", body.currency.toUpperCase(), now(), id);
  return ok(c, { id });
};
