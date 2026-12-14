import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

type TodoRow = { id: string; title: string; notes: string | null; due_date: string | null; important: number; done: number; created_at: string };

const LIST_TODOS = `
  SELECT id, title, notes, due_date, important, done, created_at
  FROM todos
  WHERE user_id = @userId
  ORDER BY created_at, id`;

export const listHandler = async (c: AppContext) => {
  const rows = await all<TodoRow>(c.env.DB, LIST_TODOS, { userId: c.get("userId") });
  return ok(c, rows.map((t) => ({ id: t.id, title: t.title, notes: t.notes, dueDate: t.due_date, important: !!t.important, done: !!t.done, createdAt: t.created_at })));
};
