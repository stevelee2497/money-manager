import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal, type OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { EMPTY, catchError, finalize } from "rxjs";
import { Modal, ModalActions } from "../../../components/modal.component";
import { Api } from "../../../lib/api.service";
import type { Todo } from "../../../lib/types";

@Component({
  selector: "app-todo-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Modal, ModalActions],
  template: `
    <app-modal [title]="todo() ? 'Edit Todo' : 'Add Todo'" [error]="error()" (close)="close.emit()">
      <div>
        <label class="form-label" for="todo-title">Title *</label>
        <input id="todo-title" [(ngModel)]="title" (keydown.enter)="save()" class="form-input" placeholder="Todo title" />
      </div>
      <div>
        <label class="form-label" for="todo-due">Due date</label>
        <input id="todo-due" type="date" [(ngModel)]="dueDate" class="form-input" />
      </div>
      <div>
        <label class="form-label" for="todo-notes">Notes</label>
        <textarea id="todo-notes" [(ngModel)]="notes" class="form-input" rows="3" placeholder="Notes"></textarea>
      </div>
      <label class="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <input type="checkbox" [(ngModel)]="important" /> Important
      </label>
      <app-modal-actions [saving]="saving()" (cancel)="close.emit()" (save)="save()" />
    </app-modal>
  `,
})
export class TodoModal implements OnInit {
  readonly todo = input<Todo | null>(null);
  readonly close = output();
  readonly saved = output();

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly title = signal("");
  protected readonly notes = signal("");
  protected readonly dueDate = signal("");
  protected readonly important = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    const todo = this.todo();
    this.title.set(todo?.title ?? "");
    this.notes.set(todo?.notes ?? "");
    this.dueDate.set(todo?.dueDate ?? "");
    this.important.set(todo?.important ?? false);
  }

  protected save() {
    const title = this.title().trim();
    if (!title) return this.error.set("Title is required.");
    this.error.set(null);
    this.saving.set(true);
    const body = { title, notes: this.notes().trim() || null, dueDate: this.dueDate() || null, important: this.important() };
    const todo = this.todo();
    const request = todo ? this.api.updateTodo(todo.id, body) : this.api.createTodo(body);
    request.pipe(catchError(() => EMPTY), finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.saved.emit());
  }
}
