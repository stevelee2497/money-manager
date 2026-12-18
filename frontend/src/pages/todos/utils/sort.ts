import type { Todo } from "../../../lib/types";

/** Open todos: important first, then most recently created first. */
export const sortOpen = (todos: Todo[]) =>
  todos
    .filter((t) => !t.done)
    .sort((a, b) => Number(b.important) - Number(a.important) || b.createdAt.localeCompare(a.createdAt));

export const isOverdue = (todo: Todo, today: string) => !todo.done && !!todo.dueDate && todo.dueDate < today;
