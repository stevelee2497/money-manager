import { z } from "zod";
import { newId, stmt } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";
import { parseBody, required } from "../../lib/validate";

const importSchema = z.object({
  quotes: z.array(z.object({ text: required("Text"), author: z.string().nullish() }), { error: "Quotes are required." }).min(1, "Quotes are required."),
});

const INSERT_QUOTE = `
  INSERT OR IGNORE INTO quotes (id, text, author)
  VALUES (@id, @text, @author)`;

export const importHandler = async (c: AppContext) => {
  const body = await parseBody(c, importSchema);
  const results = await c.env.DB.batch(body.quotes.map((q) => stmt(c.env.DB, INSERT_QUOTE, { id: newId(), text: q.text, author: q.author || null })));
  return ok(c, { imported: results.reduce((sum, r) => sum + r.meta.changes, 0) });
};
