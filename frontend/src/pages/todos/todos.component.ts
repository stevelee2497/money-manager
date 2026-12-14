import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError, finalize } from "rxjs";
import { ConfirmDialog } from "../../components/confirm-dialog.component";
import { Glyph } from "../../components/glyph.component";
import { Spinner } from "../../components/spinner.component";
import { Api } from "../../lib/api.service";
import { todayIso } from "../../lib/format";
import { valueOf } from "../../lib/resource";
import type { Todo } from "../../lib/types";
import { TodoModal } from "./components/todo-modal.component";
import { TodoRow } from "./components/todo-row.component";
import { ADD_PATH } from "./utils/paths";
import { isOverdue, sortOpen } from "./utils/sort";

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
  protected readonly deleting = signal<Todo | null>(null);
  protected readonly deleteMessage = computed(() => `Delete '${this.deleting()?.title}'?`);

  private readonly todosResource = rxResource({ stream: () => this.api.getTodos() });
  protected readonly loading = computed(() => this.todosResource.isLoading() && !this.todosResource.hasValue());
  private readonly todos = computed(() => valueOf(this.todosResource) ?? []);
  protected readonly open = computed(() => sortOpen(this.todos()));
  protected readonly done = computed(() => this.todos().filter((t) => t.done));
  protected readonly overdue = (todo: Todo) => isOverdue(todo, this.today);

  protected toggle(todo: Todo) {
    this.api.updateTodo(todo.id, { done: !todo.done }).pipe(catchError(() => EMPTY), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.todosResource.reload());
  }

  protected saved() {
    this.form.set(null);
    this.todosResource.reload();
  }

  protected confirmDelete() {
    const deleting = this.deleting();
    if (!deleting) return;
    this.api.deleteTodo(deleting.id).pipe(catchError(() => EMPTY), finalize(() => this.deleting.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.todosResource.reload());
  }
}
