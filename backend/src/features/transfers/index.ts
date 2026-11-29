import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteTransfer } from "./transfers.delete";
import { listTransfers } from "./transfers.list";
import { createTransfer } from "./transfers.post";

export type TransferRow = { id: string; from_wallet_id: string; from_wallet_name: string; to_wallet_id: string; to_wallet_name: string; amount: number; date: string; note: string | null; from_transaction_id: string; to_transaction_id: string };

export const transfers = new Hono<AppEnv>();

transfers.get("/", listTransfers);
transfers.post("/", createTransfer);
transfers.delete("/:id", deleteTransfer);
