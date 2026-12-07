import { z } from "zod";
import { first, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, parseBody, required } from "../../lib/validate";

const updateSchema = z.object({ name: required("Name").max(100, "Name must be at most 100 characters.").nullish(), icon: z.string().nullish() });

const FIND_HABIT = "SELECT name, icon FROM habits WHERE id = @id AND user_id = @userId";

const UPDATE_HABIT = "UPDATE habits SET name = @name, icon = @icon WHERE id = @id";

export const updateHandler = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const habit = await first<{ name: string; icon: string | null }>(c.env.DB, FIND_HABIT, { id, userId: c.get("userId") });
  if (!habit) throw notFound();
  await run(c.env.DB, UPDATE_HABIT, { name: body.name ?? habit.name, icon: body.icon ?? habit.icon, id });
  return ok(c, { id });
};
