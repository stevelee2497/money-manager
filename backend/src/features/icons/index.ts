import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteIcon } from "./icons.delete";
import { listIcons } from "./icons.list";
import { updateIcon } from "./icons.patch";
import { createIcon } from "./icons.post";
import { uploadIcon } from "./icons.upload";

export { serveIconFile } from "./icons.file";

export type IconRow = { id: string; user_id: string | null; value: string; name: string; grp: string; sort_order: number; is_system: number };

export const icons = new Hono<AppEnv>();

icons.get("/", listIcons);
icons.post("/", createIcon);
icons.post("/upload", uploadIcon);
icons.patch("/:id", updateIcon);
icons.delete("/:id", deleteIcon);
