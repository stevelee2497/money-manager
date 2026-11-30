import { newId } from "../../lib/db";
import { fieldError } from "../../lib/errors";
import { ok } from "../../lib/json";
import type { AppContext } from "../../lib/types";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const CONTENT_TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml" };

export const uploadHandler = async (c: AppContext) => {
  const form = await c.req.formData().catch(() => undefined);
  const file = form?.get("file");
  if (!(file instanceof File)) throw fieldError("file", "File is required.");
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (!CONTENT_TYPES[ext]) throw fieldError("file", "Only jpg, png, gif, webp, and svg image files are allowed.");
  if (file.size > MAX_UPLOAD_BYTES) throw fieldError("file", "File must be 5 MB or smaller.");
  const key = `${newId()}${ext}`;
  await c.env.ICONS.put(`icons/${key}`, await file.arrayBuffer(), { httpMetadata: { contentType: CONTENT_TYPES[ext] } });
  return ok(c, { iconUrl: `${new URL(c.req.url).origin}/api/icons/files/${key}` });
};
