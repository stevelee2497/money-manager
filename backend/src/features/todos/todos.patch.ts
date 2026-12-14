import { z } from "zod";
import { first, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam, isoDate, parseBody, required } from "../../lib/validate";

const updateSchema = z.object({
  title: required("Title").max(200, "Title must be at most 200 characters.").nullish(),
  notes: z.string().max(2000, "Notes must be at most 2000 characters.").nullish(),
  dueDate: isoDate("Due date").nullish(),
  important: z.boolean().nullish(),
  done: z.boolean().nullish(),
});

type TodoRow = { title: string; notes: string | null; due_date: string | null; important: number; done: number };

const FIND_TODO = "SELECT title, notes, due_date, important, done FROM todos WHERE id = @id AND user_id = @userId";

const UPDATE_TODO = `
  UPDATE todos
  SET title = @title, notes = @notes, due_date = @dueDate, important = @important, done = @done
  WHERE id = @id`;

export const updateHandler = async (c: AppContext) => {
  const id = idParam(c);
  const body = await parseBody(c, updateSchema);
  const todo = await first<TodoRow>(c.env.DB, FIND_TODO, { id, userId: c.get("userId") });
  if (!todo) throw notFound();
  // notes and dueDate: null clears the value, omitted keeps it.
  await run(c.env.DB, UPDATE_TODO, {
    id,
    title: body.title ?? todo.title,
    notes: body.notes === undefined ? todo.notes : body.notes || null,
    dueDate: body.dueDate === undefined ? todo.due_date : body.dueDate,
    important: body.important === undefined || body.important === null ? todo.important : +body.important,
    done: body.done === undefined || body.done === null ? todo.done : +body.done,
  });
  return ok(c, { id });
};
