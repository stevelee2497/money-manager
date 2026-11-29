import { Hono } from "hono";
import type { AppEnv } from "../../lib/types";
import { deleteCategory } from "./categories.delete";
import { listCategories } from "./categories.list";
import { updateCategory } from "./categories.patch";
import { createCategory } from "./categories.post";

export type CategoryRow = { id: string; user_id: string | null; name: string; type: string; icon: string | null; is_system: number };

export const categories = new Hono<AppEnv>();

categories.get("/", listCategories);
categories.post("/", createCategory);
categories.patch("/:id", updateCategory);
categories.delete("/:id", deleteCategory);
