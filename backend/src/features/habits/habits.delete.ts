import { first, stmt } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam } from "../../lib/validate";

const HABIT_EXISTS = "SELECT 1 AS x FROM habits WHERE id = @id AND user_id = @userId";

const DELETE_LOGS = "DELETE FROM habit_logs WHERE habit_id = @id";

const DELETE_HABIT = "DELETE FROM habits WHERE id = @id";

export const deleteHandler = async (c: AppContext) => {
  const id = idParam(c);
  if (!(await first(c.env.DB, HABIT_EXISTS, { id, userId: c.get("userId") }))) throw notFound();
  await c.env.DB.batch([stmt(c.env.DB, DELETE_LOGS, { id }), stmt(c.env.DB, DELETE_HABIT, { id })]);
  return ok(c, { success: true });
};
