import { z } from "zod";
import { newId, now, run } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { isoDate, parseBody, required } from "../../lib/validate";

const createSchema = z.object({
  title: required("Title").max(200, "Title must be at most 200 characters."),
  notes: z.string().max(2000, "Notes must be at most 2000 characters.").nullish(),
  dueDate: isoDate("Due date").nullish(),
  important: z.boolean().default(false),
});

const INSERT_TODO = `
  INSERT INTO todos (id, user_id, title, notes, due_date, important, done, created_at)
  VALUES (@id, @userId, @title, @notes, @dueDate, @important, 0, @createdAt)`;

export const createHandler = async (c: AppContext) => {
  const body = await parseBody(c, createSchema);
  const id = newId();
  await run(c.env.DB, INSERT_TODO, { id, userId: c.get("userId"), title: body.title, notes: body.notes || null, dueDate: body.dueDate, important: +body.important, createdAt: now() });
  return ok(c, { id });
};
