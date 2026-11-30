import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters."), type: z.enum(["Income", "Expense"], { error: "Type is required." }), icon: z.string().nullish() });

const INSERT_CATEGORY = `
  INSERT INTO categories (id, user_id, name, type, icon, is_system, created_at)
  VALUES (@id, @userId, @name, @type, @icon, 0, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, INSERT_CATEGORY, { id, userId: c.get("userId"), name: body.name, type: body.type, icon: body.icon, createdAt: now() });
  return ok(c, { id });
};
