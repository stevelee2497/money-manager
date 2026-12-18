import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./habits.delete";
import { listHandler } from "./habits.list";
import { logHandler } from "./habits.log";
import { updateHandler } from "./habits.patch";
import { createHandler } from "./habits.post";
import { reorderHandler } from "./habits.reorder";

export const habits = new Hono<AppEnv>();

habits.get("/", listHandler);
habits.post("/", createHandler);
habits.put("/order", reorderHandler);
habits.patch("/:id", updateHandler);
habits.delete("/:id", deleteHandler);
habits.post("/:id/logs", logHandler);
