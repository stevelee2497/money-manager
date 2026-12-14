import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { Glyph } from "../../../components/glyph.component";
import { formatDisplayDate } from "../../../lib/format";
import type { Todo } from "../../../lib/types";
import { CHECK_PATH, DELETE_PATH, EDIT_PATH } from "../utils/paths";

@Component({
  selector: "app-todo-row",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Glyph],
  host: { class: "contents" },
  template: `
    <div class="card flex items-center gap-3 py-3 mb-2" [class.opacity-70]="todo().done">
      @if (todo().done) {
        <button type="button" class="shrink-0 w-5 h-5 rounded-full border-2 border-green-500 bg-green-500 hover:bg-green-400 transition-colors flex items-center justify-center" title="Mark incomplete" aria-label="Mark incomplete" (click)="toggle.emit()">
          <app-glyph [d]="checkPath" size="w-3 h-3 text-white" />
        </button>
      } @else {
        <button type="button" class="shrink-0 w-5 h-5 rounded-full border-2 border-gray-400 hover:border-indigo-500 transition-colors" title="Mark complete" aria-label="Mark complete" (click)="toggle.emit()"></button>
      }
      <div class="flex-1 min-w-0">
        <div class="font-medium text-sm truncate" [class]="todo().done ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-gray-100'">
          {{ todo().title }}
        </div>
        @if (todo().dueDate; as due) {
          <div class="text-xs" [class]="overdue() ? 'text-red-600 dark:text-red-400' : 'text-gray-400'" data-testid="todo-due">{{ display(due) }}</div>
        }
        @if (todo().notes; as notes) {
          <div class="text-xs text-gray-400 truncate">{{ notes }}</div>
        }
      </div>
      <div class="flex items-center gap-2 justify-end">
              @if (todo().important) {
                <span title="Important" class="text-yellow-400">★</span>
              }
        <button type="button" class="text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0 transition-colors" title="Edit" aria-label="Edit todo" (click)="edit.emit()"><app-glyph [d]="editPath" size="w-4 h-4" /></button>
        <button type="button" class="text-gray-400 hover:text-red-600 shrink-0 transition-colors" title="Delete" aria-label="Delete todo" (click)="remove.emit()"><app-glyph [d]="deletePath" size="w-4 h-4" /></button>
      </div>
    </div>
  `,
})
export class TodoRow {
  readonly todo = input.required<Todo>();
  readonly overdue = input(false);
  readonly toggle = output();
  readonly edit = output();
  readonly remove = output();
  protected readonly checkPath = CHECK_PATH;
  protected readonly editPath = EDIT_PATH;
  protected readonly deletePath = DELETE_PATH;
  protected readonly display = formatDisplayDate;
}
