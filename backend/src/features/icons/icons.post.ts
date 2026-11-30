import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ value: required("Value"), name: required("Name").max(100, "Name must be at most 100 characters."), group: z.enum(["Wallet", "Category", "General"], { error: "Group is required." }), sortOrder: z.number().int().default(0) });

const INSERT_ICON = `
  INSERT INTO icons (id, user_id, value, name, grp, sort_order, is_system, created_at)
  VALUES (@id, @userId, @value, @name, @group, @sortOrder, 0, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, INSERT_ICON, { id, userId: c.get("userId"), value: body.value, name: body.name, group: body.group, sortOrder: body.sortOrder, createdAt: now() });
  return ok(c, { id });
};
