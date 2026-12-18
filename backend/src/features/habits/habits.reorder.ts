import { z } from "zod";
import { all, stmt } from "../../lib/db";
import { fieldError, notFound } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { NIL_ID, parseBody, required } from "../../lib/validate";

const reorderSchema = z.object({ ids: z.array(required("Id").refine((id) => id !== NIL_ID, "Id is required."), { error: "Ids are required." }) });

const USER_HABIT_IDS = "SELECT id FROM habits WHERE user_id = @userId";

const SET_ORDER = "UPDATE habits SET sort_order = @sortOrder WHERE id = @id AND user_id = @userId";

export const reorderHandler = async (c: AppContext) => {
  const { ids } = await parseBody(c, reorderSchema);
  const userId = c.get("userId");
  const owned = new Set((await all<{ id: string }>(c.env.DB, USER_HABIT_IDS, { userId })).map((h) => h.id));
  if (ids.some((id) => !owned.has(id))) throw notFound();
  if (new Set(ids).size !== owned.size || ids.length !== owned.size) throw fieldError("ids", "Ids must list every habit exactly once.");
  await c.env.DB.batch(ids.map((id, sortOrder) => stmt(c.env.DB, SET_ORDER, { id, userId, sortOrder })));
  return ok(c, { success: true });
};
