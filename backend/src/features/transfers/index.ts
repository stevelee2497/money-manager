import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteHandler } from "./transfers.delete";
import { listHandler } from "./transfers.list";
import { updateHandler } from "./transfers.patch";
import { createHandler } from "./transfers.post";

export type TransferRow = { id: string; from_wallet_id: string; from_wallet_name: string; to_wallet_id: string; to_wallet_name: string; amount: number; date: string; note: string | null; from_transaction_id: string; to_transaction_id: string };

export const transfers = new Hono<AppEnv>();

transfers.get("/", listHandler);
transfers.post("/", createHandler);
transfers.patch("/:id", updateHandler);
transfers.delete("/:id", deleteHandler);
