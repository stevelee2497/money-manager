import { first } from "../../lib/db";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

type QuoteRow = { id: string; text: string; author: string | null };

const RANDOM_QUOTE = `
  SELECT id, text, author
  FROM quotes
  ORDER BY RANDOM()
  LIMIT 1`;

// An empty table is a 200 with {} so the global interceptor doesn't toast an error.
export const randomHandler = async (c: AppContext) => {
  const quote = await first<QuoteRow>(c.env.DB, RANDOM_QUOTE);
  return ok(c, quote ?? {});
};
