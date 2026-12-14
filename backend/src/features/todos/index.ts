import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./todos.delete";
import { listHandler } from "./todos.list";
import { updateHandler } from "./todos.patch";
import { createHandler } from "./todos.post";

export const todos = new Hono<AppEnv>();

todos.get("/", listHandler);
todos.post("/", createHandler);
todos.patch("/:id", updateHandler);
todos.delete("/:id", deleteHandler);
