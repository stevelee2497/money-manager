import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./transactions.delete";
import { getHandler } from "./transactions.get";
import { listHandler } from "./transactions.list";
import { updateHandler } from "./transactions.patch";
import { createHandler } from "./transactions.post";
import { summarizeHandler } from "./transactions.summary";

export type TxRow = { id: string; amount: number; type: string; date: string; note: string | null; wallet_id: string; wallet_name: string; category_id: string | null; category_name: string | null; is_transfer: number; transfer_id?: string | null; from_wallet_id?: string | null; to_wallet_id?: string | null };

export const transactions = new Hono<AppEnv>();

transactions.get("/", listHandler);
transactions.get("/summary", summarizeHandler);
transactions.get("/:id", getHandler);
transactions.post("/", createHandler);
transactions.patch("/:id", updateHandler);
transactions.delete("/:id", deleteHandler);
