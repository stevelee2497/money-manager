import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { Glyph } from "../../../components/glyph.component";
import { Icon } from "../../../components/icon.component";
import type { Habit } from "../../../lib/types";
import { EDIT_PATH } from "../utils/paths";

export const DEFAULT_ICON = "✅";

/** Tap the card to log the habit; the pencil (hover on desktop, always on mobile) opens edit. */
@Component({
  selector: "app-habit-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Glyph, Icon],
  host: { class: "block relative group w-56 h-44" },
  template: `
    <button type="button" class="card w-full h-full flex flex-col items-center gap-2 text-center cursor-pointer transition-colors hover:border-indigo-300 dark:hover:border-indigo-600 active:scale-95" [attr.aria-label]="'Log ' + habit().name" (click)="log.emit()">
      <span class="text-xs text-gray-500 dark:text-gray-400 truncate w-full px-5">{{ habit().name }}</span>
      <span class="text-3xl font-semibold text-gray-900 dark:text-gray-100" data-testid="habit-count">{{ habit().todayCount }}</span>
      <span class="flex-1 flex items-center justify-center text-gray-700 dark:text-gray-200">
        <app-icon [value]="habit().icon" [fallback]="defaultIcon" size="w-10 h-10" emojiClass="text-4xl leading-none" />
      </span>
      <span class="flex flex-wrap justify-center gap-1 w-full min-h-2">
        @for (n of squares(); track n) {
          <span class="w-2 h-2 rounded-sm bg-indigo-500" data-testid="habit-square"></span>
        }
      </span>
    </button>
    <button type="button" class="absolute top-2 right-2 p-1 text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" title="Edit habit" aria-label="Edit habit" (click)="edit.emit()">
      <app-glyph [d]="editPath" size="w-4 h-4" />
    </button>
  `,
})
export class HabitCard {
  readonly habit = input.required<Habit>();
  readonly log = output();
  readonly edit = output();

  protected readonly defaultIcon = DEFAULT_ICON;
  protected readonly editPath = EDIT_PATH;
  protected squares() {
    return Array.from({ length: this.habit().todayCount }, (_, i) => i);
  }
}
