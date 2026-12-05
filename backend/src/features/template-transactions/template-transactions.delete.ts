import { first, run } from "../../lib/db";
import { notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { idParam } from "../../lib/validate";

const FIND_TEMPLATE = "SELECT 1 AS x FROM template_transactions WHERE id = @id AND user_id = @userId";

const DELETE_TEMPLATE = "DELETE FROM template_transactions WHERE id = @id";

export const deleteHandler = async (c: AppContext) => {
  const id = idParam(c);
  if (!(await first(c.env.DB, FIND_TEMPLATE, { id, userId: c.get("userId") }))) throw notFound();
  await run(c.env.DB, DELETE_TEMPLATE, { id });
  return ok(c, { success: true });
};
