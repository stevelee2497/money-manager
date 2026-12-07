import { z } from "zod";
import { first, newId, now, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, isoDate, parseBody } from "../../lib/validate";

const logSchema = z.object({ date: isoDate("Date") });

const HABIT_EXISTS = "SELECT 1 AS x FROM habits WHERE id = @id AND user_id = @userId";

const INSERT_LOG = `
  INSERT INTO habit_logs (id, habit_id, log_date, created_at)
  VALUES (@id, @habitId, @date, @createdAt)`;

const COUNT_LOGS = "SELECT COUNT(*) AS count FROM habit_logs WHERE habit_id = @habitId AND log_date = @date";

export const logHandler = async (c: AppContext) => {
  const habitId = idParam(c);
  const { date } = await parseBody(c, logSchema);
  if (!(await first(c.env.DB, HABIT_EXISTS, { id: habitId, userId: c.get("userId") }))) throw notFound();
  await run(c.env.DB, INSERT_LOG, { id: newId(), habitId, date, createdAt: now() });
  const row = await first<{ count: number }>(c.env.DB, COUNT_LOGS, { habitId, date });
  return ok(c, { id: habitId, todayCount: row!.count });
};
