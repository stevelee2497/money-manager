import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";
import type { WalletRow } from "./index";

const updateSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters.").nullish(), icon: z.string().nullish() });

export const updateWallet = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const wallet = await first<Pick<WalletRow, "name" | "icon">>(c.env.DB, "SELECT name, icon FROM wallets WHERE id = ? AND user_id = ?", id, c.get("userId"));
  if (!wallet) throw notFound();
  await run(c.env.DB, "UPDATE wallets SET name = ?, icon = ?, updated_at = ? WHERE id = ?", body.name ?? wallet.name, body.icon ?? wallet.icon, now(), id);
  return ok(c, { id });
};
