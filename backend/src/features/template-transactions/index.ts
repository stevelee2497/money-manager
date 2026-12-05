import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./template-transactions.delete";
import { listHandler } from "./template-transactions.list";
import { createHandler } from "./template-transactions.post";

export const templateTransactions = new Hono<AppEnv>();

templateTransactions.get("/", listHandler);
templateTransactions.post("/", createHandler);
templateTransactions.delete("/:id", deleteHandler);
