import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { configureWallet } from "./wallets.config";
import { deleteWallet } from "./wallets.delete";
import { getWallet } from "./wallets.get";
import { listWallets } from "./wallets.list";
import { updateWallet } from "./wallets.patch";
import { createWallet } from "./wallets.post";

export type WalletRow = { id: string; name: string; initial_balance: number; currency: string; icon: string | null; balance: number };

export const wallets = new Hono<AppEnv>();

wallets.get("/", listWallets);
wallets.get("/:id", getWallet);
wallets.post("/", createWallet);
wallets.patch("/:id", updateWallet);
wallets.put("/:id/config", configureWallet);
wallets.delete("/:id", deleteWallet);
