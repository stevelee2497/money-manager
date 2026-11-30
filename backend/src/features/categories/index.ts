import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./categories.delete";
import { listHandler } from "./categories.list";
import { updateHandler } from "./categories.patch";
import { createHandler } from "./categories.post";

export type CategoryRow = { id: string; user_id: string | null; name: string; type: string; icon: string | null; is_system: number };

export const categories = new Hono<AppEnv>();

categories.get("/", listHandler);
categories.post("/", createHandler);
categories.patch("/:id", updateHandler);
categories.delete("/:id", deleteHandler);
