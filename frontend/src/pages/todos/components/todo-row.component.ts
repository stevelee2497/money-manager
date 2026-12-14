import { ChangeDetectionStrategy, Component, effect, input, output, signal } from "@angular/core";
import { Glyph } from "../../../components/glyph.component";
import { formatDisplayDate } from "../../../lib/format";
import type { Todo } from "../../../lib/types";
import { CHECK_PATH, DELETE_PATH, STAR_PATH } from "../utils/paths";

@Component({
  selector: "app-todo-row",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Glyph],
  host: { class: "contents" },
  template: `
    <div class="card flex items-center gap-2 sm:gap-3 px-3 sm:px-6 py-2 sm:py-3 mb-1.5 sm:mb-2 transition-opacity todo-enter" [class.todo-flash]="flash()" (animationend)="flash.set(false)" [class.opacity-70]="todo().done || todo().pending" [class.cursor-pointer]="!todo().pending" [attr.tabindex]="todo().pending ? null : 0" (click)="todo().pending || edit.emit()" (keydown.enter)="activate($event)" (keydown.space)="activate($event)">
      @if (todo().done) {
        <button type="button" class="todo-check shrink-0 w-5 h-5 rounded-full border-2 border-green-500 bg-green-500 hover:bg-green-400 transition-colors flex items-center justify-center" title="Mark incomplete" aria-label="Mark incomplete" [disabled]="todo().pending" (click)="$event.stopPropagation(); toggle.emit()">
          <app-glyph [d]="checkPath" size="w-3 h-3 text-white" />
        </button>
      } @else {
        <button type="button" class="shrink-0 w-5 h-5 rounded-full border-2 border-gray-400 hover:border-indigo-500 transition-colors" title="Mark complete" aria-label="Mark complete" [disabled]="todo().pending" (click)="$event.stopPropagation(); toggle.emit()"></button>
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
      <div class="flex items-center gap-1 justify-end">
        <button type="button" class="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shrink-0 transition-colors" [class]="todo().important ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-400 dark:text-gray-600'" [title]="todo().important ? 'Remove important' : 'Mark important'" [attr.aria-label]="todo().important ? 'Remove important' : 'Mark important'" [attr.aria-pressed]="todo().important" [disabled]="todo().pending" (click)="$event.stopPropagation(); star.emit()">
          <app-glyph [d]="starPath" [size]="todo().important ? 'w-5 h-5 fill-current' : 'w-5 h-5'" />
        </button>
        <button type="button" class="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-gray-400 hover:text-red-600 shrink-0 transition-colors" title="Delete" aria-label="Delete todo" [disabled]="todo().pending" (click)="$event.stopPropagation(); remove.emit()"><app-glyph [d]="deletePath" size="w-4 h-4" /></button>
      </div>
    </div>
  `,
})
export class TodoRow {
  readonly todo = input.required<Todo>();
  readonly overdue = input(false);
  readonly toggle = output();
  readonly star = output();
  readonly edit = output();
  readonly remove = output();
  protected readonly checkPath = CHECK_PATH;
  protected readonly starPath = STAR_PATH;
  protected readonly deletePath = DELETE_PATH;
  protected readonly display = formatDisplayDate;
  protected readonly flash = signal(false);
  private seen: Todo | null = null;

  constructor() {
    effect(() => {
      const todo = this.todo();
      const prev = this.seen;
      this.seen = todo;
      if (prev && !todo.pending && (prev.title !== todo.title || prev.notes !== todo.notes || prev.dueDate !== todo.dueDate)) {
        this.flash.set(true);
      }
    });
  }

  // Enter/Space on a child button bubbles up; only react when the row itself has focus.
  protected activate(event: Event) {
    if (event.target !== event.currentTarget || this.todo().pending) return;
    event.preventDefault();
    this.edit.emit();
  }
}
