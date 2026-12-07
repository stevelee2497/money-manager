import { z } from "zod";
import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, parseQuery } from "../../lib/validate";

const listSchema = z.object({ date: isoDate("Date") });

type HabitRow = { id: string; name: string; icon: string | null; today_count: number; missed_days: number };

// Days since the last log up to @date (or since creation if never logged); 0 when logged on @date.
const LIST_HABITS = `
  SELECT h.id, h.name, h.icon,
    (SELECT COUNT(*) FROM habit_logs l WHERE l.habit_id = h.id AND l.log_date = @date) AS today_count,
    MAX(0, CAST(julianday(@date) - julianday(COALESCE(
      (SELECT MAX(l.log_date) FROM habit_logs l WHERE l.habit_id = h.id AND l.log_date <= @date),
      substr(h.created_at, 1, 10))) AS INTEGER)) AS missed_days
  FROM habits h
  WHERE h.user_id = @userId
  ORDER BY h.created_at, h.id`;

export const listHandler = async (c: AppContext) => {
  const { date } = parseQuery(c, listSchema);
  const rows = await all<HabitRow>(c.env.DB, LIST_HABITS, { userId: c.get("userId"), date });
  return ok(c, rows.map((h) => ({ id: h.id, name: h.name, icon: h.icon, todayCount: h.today_count, missedDays: h.missed_days })));
};
