import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./icons.delete";
import { listHandler } from "./icons.list";
import { updateHandler } from "./icons.patch";
import { createHandler } from "./icons.post";
import { uploadHandler } from "./icons.upload";

export { serveHandler } from "./icons.file";

export type IconRow = { id: string; user_id: string | null; value: string; name: string; grp: string; sort_order: number; is_system: number };

export const icons = new Hono<AppEnv>();

icons.get("/", listHandler);
icons.post("/", createHandler);
icons.post("/upload", uploadHandler);
icons.patch("/:id", updateHandler);
icons.delete("/:id", deleteHandler);
