import { notFound } from "../../lib/errors";
import type { AppContext } from "../../lib/types";

const FILE_KEY = /^[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|svg)$/;

/** Public (no auth): icons are shown by plain <img> tags. Registered directly on the app in src/index.ts. */
export const serveIconFile = async (c: AppContext) => {
  const key = c.req.param("key") ?? "";
  const object = FILE_KEY.test(key) ? await c.env.ICONS.get(`icons/${key}`) : null;
  if (!object) throw notFound();
  return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
};
