import { first, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam } from "../../lib/validate";

const TODO_EXISTS = "SELECT 1 AS x FROM todos WHERE id = @id AND user_id = @userId";

const DELETE_TODO = "DELETE FROM todos WHERE id = @id";

export const deleteHandler = async (c: AppContext) => {
  const id = idParam(c);
  if (!(await first(c.env.DB, TODO_EXISTS, { id, userId: c.get("userId") }))) throw notFound();
  await run(c.env.DB, DELETE_TODO, { id });
  return ok(c, { success: true });
};
