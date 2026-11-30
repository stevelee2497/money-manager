import { z } from "zod";
import { first, now, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";
import type { WalletRow } from "./index";

const updateSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters.").nullish(), icon: z.string().nullish() });

const FIND_WALLET = "SELECT name, icon FROM wallets WHERE id = @id AND user_id = @userId";

const UPDATE_WALLET = "UPDATE wallets SET name = @name, icon = @icon, updated_at = @updatedAt WHERE id = @id";

export const updateHandler = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const wallet = await first<Pick<WalletRow, "name" | "icon">>(c.env.DB, FIND_WALLET, { id, userId: c.get("userId") });
  if (!wallet) throw notFound();
  await run(c.env.DB, UPDATE_WALLET, { name: body.name ?? wallet.name, icon: body.icon ?? wallet.icon, updatedAt: now(), id });
  return ok(c, { id });
};
