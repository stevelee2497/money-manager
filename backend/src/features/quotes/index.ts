import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { importHandler } from "./quotes.import";
import { randomHandler } from "./quotes.random";

export const quotes = new Hono<AppEnv>();

quotes.get("/random", randomHandler);
quotes.post("/import", importHandler);
