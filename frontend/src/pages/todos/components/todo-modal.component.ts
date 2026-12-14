import { ChangeDetectionStrategy, Component, input, output, signal, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Modal, ModalActions } from "../../../components/modal.component";
import type { Todo, TodoInput } from "../../../lib/types";

@Component({
  selector: "app-todo-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Modal, ModalActions],
  template: `
    <app-modal [title]="todo() ? 'Edit Todo' : 'Add Todo'" [error]="error()" (close)="close.emit()">
      <div>
        <label class="form-label" for="todo-title">Title *</label>
        <input id="todo-title" [(ngModel)]="title" (keydown.enter)="submit()" class="form-input" placeholder="Todo title" />
      </div>
      <div>
        <label class="form-label" for="todo-due">Due date</label>
        <input id="todo-due" type="date" [(ngModel)]="dueDate" class="form-input" />
      </div>
      <div>
        <label class="form-label" for="todo-notes">Notes</label>
        <textarea id="todo-notes" [(ngModel)]="notes" class="form-input" rows="3" placeholder="Notes"></textarea>
      </div>
      <app-modal-actions (cancel)="close.emit()" (save)="submit()">
        @if (todo(); as current) {
          <button class="btn-danger mr-auto" (click)="remove.emit(current)">Delete</button>
        }
      </app-modal-actions>
    </app-modal>
  `,
})
export class TodoModal implements OnInit {
  readonly todo = input<Todo | null>(null);
  readonly close = output();
  readonly remove = output<Todo>();
  readonly save = output<TodoInput>();

  protected readonly title = signal("");
  protected readonly notes = signal("");
  protected readonly dueDate = signal("");
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    const todo = this.todo();
    this.title.set(todo?.title ?? "");
    this.notes.set(todo?.notes ?? "");
    this.dueDate.set(todo?.dueDate ?? "");
  }

  protected submit() {
    const title = this.title().trim();
    if (!title) return this.error.set("Title is required.");
    this.save.emit({ title, notes: this.notes().trim() || null, dueDate: this.dueDate() || null });
  }
}
