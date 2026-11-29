import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters."), type: z.enum(["Income", "Expense"], { error: "Type is required." }), icon: z.string().nullish() });

export const createCategory = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, "INSERT INTO categories (id, user_id, name, type, icon, is_system, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)", id, c.get("userId"), body.name, body.type, body.icon ?? null, now());
  return ok(c, { id });
};
