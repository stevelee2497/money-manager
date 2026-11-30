import { z } from "zod";
import { all } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseQuery } from "../../lib/validate";
import type { IconRow } from "./index";

const GROUPS = ["Wallet", "Category", "General"];
const listSchema = z.object({ group: z.string().optional() });

const toIcon = (i: IconRow) => ({ id: i.id, value: i.value, name: i.name, group: i.grp, sortOrder: i.sort_order, isSystem: !!i.is_system });

const LIST_ICONS = `
  SELECT * FROM icons
  WHERE (is_system = 1 OR user_id = @userId) AND (@group IS NULL OR grp = @group OR grp = 'General')
  ORDER BY sort_order, name`;

export const listHandler = async (c: AppContext) => {
  const { group: g } = parseQuery(c, listSchema);
  const group = GROUPS.find((name) => name.toLowerCase() === g?.toLowerCase()) ?? null;
  const rows = await all<IconRow>(c.env.DB, LIST_ICONS, { userId: c.get("userId"), group });
  return ok(c, rows.map(toIcon));
};
