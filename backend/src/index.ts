import { Hono } from "hono";
import { cors } from "hono/cors";
import { timing } from "hono/timing";
import { requireAuth } from "./lib/auth";
import { ApiError, notFound } from "./lib/errors";
import type { AppEnv } from "./lib/types";
import { categories } from "./features/categories";
import { habits } from "./features/habits";
import { todos } from "./features/todos";
import { icons, serveHandler } from "./features/icons";
import { quotes } from "./features/quotes";
import { templateTransactions } from "./features/template-transactions";
import { transactions } from "./features/transactions";
import { transfers } from "./features/transfers";
import { wallets } from "./features/wallets";

const app = new Hono<AppEnv>();

app.use("*", async (c, next) => { c.set("traceId", crypto.randomUUID()); await next(); });
app.use("*", timing());
app.use("*", (c, next) => cors({ origin: c.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()), allowHeaders: ["Authorization", "Content-Type"], allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], maxAge: 7200 })(c, next));

app.get("/api/icons/files/:key", serveHandler);

const api = new Hono<AppEnv>();
api.use("*", requireAuth);
api.route("/wallets", wallets);
api.route("/transactions", transactions);
api.route("/template-transactions", templateTransactions);
api.route("/transfers", transfers);
api.route("/categories", categories);
api.route("/icons", icons);
api.route("/habits", habits);
api.route("/todos", todos);
api.route("/quotes", quotes);
app.route("/api", api);

app.notFound((c) => c.json({ traceId: c.get("traceId"), code: "NOT FOUND", message: "Resource not found." }, 404));

app.onError((err, c) => {
  const traceId = c.get("traceId");
  if (err instanceof ApiError) return c.json({ traceId, code: err.code, message: err.message, errors: err.errors }, err.status as 400);
  console.error(traceId, err);
  return c.json({ traceId, code: "INTERNAL ERROR", message: "An unexpected error occurred." }, 500);
});

export default app;
