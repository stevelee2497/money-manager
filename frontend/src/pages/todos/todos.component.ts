import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, linkedSignal, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { Observable } from "rxjs";
import { ConfirmDialog } from "../../components/confirm-dialog.component";
import { Glyph } from "../../components/glyph.component";
import { Spinner } from "../../components/spinner.component";
import { Api } from "../../lib/api.service";
import { todayIso } from "../../lib/format";
import { valueOf } from "../../lib/resource";
import type { Todo, TodoInput } from "../../lib/types";
import { TodoModal } from "./components/todo-modal.component";
import { TodoRow } from "./components/todo-row.component";
import { ADD_PATH } from "./utils/paths";
import { isOverdue, sortOpen } from "./utils/sort";

const SHOW_DONE_KEY = "todos.showDone";

@Component({
  selector: "app-todos-page",
  imports: [ConfirmDialog, Glyph, Spinner, TodoModal, TodoRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./todos.component.html",
})
export class TodosComponent {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly addPath = ADD_PATH;
  protected readonly today = todayIso();
  protected readonly form = signal<{ todo: Todo | null } | null>(null);
  protected readonly showDone = signal(localStorage.getItem(SHOW_DONE_KEY) !== "false");
  protected readonly deleting = signal<Todo | null>(null);
  protected readonly deleteMessage = computed(() => `Delete '${this.deleting()?.title}'?`);

  private readonly quoteResource = rxResource({ stream: () => this.api.getRandomQuote() });
  protected readonly quote = computed(() => valueOf(this.quoteResource));

  private readonly todosResource = rxResource({ stream: () => this.api.getTodos() });
  protected readonly loading = computed(() => this.todosResource.isLoading() && !this.todosResource.hasValue());
  // Local copy that actions change at once; a reload (after a failed request) replaces it with the server's list.
  private readonly todos = linkedSignal(() => valueOf(this.todosResource) ?? []);
  protected readonly open = computed(() => sortOpen(this.todos()));
  protected readonly done = computed(() => this.todos().filter((t) => t.done));
  protected readonly overdue = (todo: Todo) => isOverdue(todo, this.today);

  protected toggleDone() {
    const next = !this.showDone();
    localStorage.setItem(SHOW_DONE_KEY, String(next));
    this.showDone.set(next);
  }

  protected toggle(todo: Todo) {
    this.change(todo.id, { done: !todo.done });
  }

  protected star(todo: Todo) {
    this.change(todo.id, { important: !todo.important });
  }

  protected save(input: TodoInput) {
    const todo = this.form()?.todo;
    this.form.set(null);
    if (todo) return this.change(todo.id, input, { title: input.title, notes: input.notes ?? undefined, dueDate: input.dueDate ?? undefined });
    const temp: Todo = { id: crypto.randomUUID(), title: input.title, notes: input.notes ?? undefined, dueDate: input.dueDate ?? undefined, important: false, done: false, createdAt: new Date().toISOString(), pending: true };
    this.todos.update((list) => [...list, temp]);
    this.sync(this.api.createTodo(input), ({ id }) => this.patch(temp.id, { id, pending: false }));
  }

  protected deleteFromModal(todo: Todo) {
    this.form.set(null);
    this.deleting.set(todo);
  }

  protected confirmDelete() {
    const deleting = this.deleting();
    this.deleting.set(null);
    if (!deleting) return;
    this.todos.update((list) => list.filter((t) => t.id !== deleting.id));
    this.sync(this.api.deleteTodo(deleting.id));
  }

  private change(id: string, body: Parameters<Api["updateTodo"]>[1], local: Partial<Todo> = body as Partial<Todo>) {
    this.patch(id, local);
    this.sync(this.api.updateTodo(id, body));
  }

  private patch(id: string, changes: Partial<Todo>) {
    this.todos.update((list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  }

  private sync<T>(request: Observable<T>, onSuccess?: (result: T) => void) {
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: onSuccess, error: () => this.todosResource.reload() });
  }
}
