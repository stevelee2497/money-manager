import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteTransaction } from "./transactions.delete";
import { getTransaction } from "./transactions.get";
import { listTransactions } from "./transactions.list";
import { updateTransaction } from "./transactions.patch";
import { createTransaction } from "./transactions.post";
import { summarizeTransactions } from "./transactions.summary";

export type TxRow = { id: string; amount: number; type: string; date: string; note: string | null; wallet_id: string; wallet_name: string; category_id: string | null; category_name: string | null; is_transfer: number };

export const transactions = new Hono<AppEnv>();

transactions.get("/", listTransactions);
transactions.get("/summary", summarizeTransactions);
transactions.get("/:id", getTransaction);
transactions.post("/", createTransaction);
transactions.patch("/:id", updateTransaction);
transactions.delete("/:id", deleteTransaction);
