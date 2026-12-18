import { z } from "zod";
import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, parseQuery } from "../../lib/validate";

const listSchema = z.object({ date: isoDate("Date") });

type HabitRow = { id: string; name: string; icon: string | null; today_count: number; missed_days: number };

// Whole days without a log before @date: counted from the day after the last log (or from creation if never logged).
const LIST_HABITS = `
  SELECT h.id, h.name, h.icon,
    (SELECT COUNT(*) FROM habit_logs l WHERE l.habit_id = h.id AND l.log_date = @date) AS today_count,
    MAX(0, CAST(julianday(@date) - julianday(COALESCE(
      (SELECT date(MAX(l.log_date), '+1 day') FROM habit_logs l WHERE l.habit_id = h.id AND l.log_date <= @date),
      substr(h.created_at, 1, 10))) AS INTEGER)) AS missed_days
  FROM habits h
  WHERE h.user_id = @userId
  ORDER BY h.sort_order, h.created_at, h.id`;

export const listHandler = async (c: AppContext) => {
  const { date } = parseQuery(c, listSchema);
  const rows = await all<HabitRow>(c.env.DB, LIST_HABITS, { userId: c.get("userId"), date });
  return ok(c, rows.map((h) => ({ id: h.id, name: h.name, icon: h.icon, todayCount: h.today_count, missedDays: h.missed_days })));
};
