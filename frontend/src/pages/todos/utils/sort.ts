import type { Todo } from "../../../lib/types";

/** Open todos: important first, then due date ascending (no due date last), then oldest first. */
export const sortOpen = (todos: Todo[]) =>
  todos
    .filter((t) => !t.done)
    .sort((a, b) => Number(b.important) - Number(a.important) || (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99") || a.createdAt.localeCompare(b.createdAt));

export const isOverdue = (todo: Todo, today: string) => !todo.done && !!todo.dueDate && todo.dueDate < today;
