import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ value: required("Value"), name: required("Name").max(100, "Name must be at most 100 characters."), group: z.enum(["Wallet", "Category", "General"], { error: "Group is required." }), sortOrder: z.number().int().default(0) });

export const createIcon = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, "INSERT INTO icons (id, user_id, value, name, grp, sort_order, is_system, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)", id, c.get("userId"), body.value, body.name, body.group, body.sortOrder, now());
  return ok(c, { id });
};
