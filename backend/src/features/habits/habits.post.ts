import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const createSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters."), icon: z.string().nullish() });

const INSERT_HABIT = `
  INSERT INTO habits (id, user_id, name, icon, created_at, sort_order)
  VALUES (@id, @userId, @name, @icon, @createdAt, (SELECT COALESCE(MAX(sort_order) + 1, 0) FROM habits WHERE user_id = @userId))`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, INSERT_HABIT, { id, userId: c.get("userId"), name: body.name, icon: body.icon, createdAt: now() });
  return ok(c, { id });
};
