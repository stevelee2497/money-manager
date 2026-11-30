import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { configureHandler } from "./wallets.config";
import { deleteHandler } from "./wallets.delete";
import { getHandler } from "./wallets.get";
import { listHandler } from "./wallets.list";
import { updateHandler } from "./wallets.patch";
import { createHandler } from "./wallets.post";

export type WalletRow = { id: string; name: string; initial_balance: number; currency: string; icon: string | null; balance: number };

export const wallets = new Hono<AppEnv>();

wallets.get("/", listHandler);
wallets.get("/:id", getHandler);
wallets.post("/", createHandler);
wallets.patch("/:id", updateHandler);
wallets.put("/:id/config", configureHandler);
wallets.delete("/:id", deleteHandler);
