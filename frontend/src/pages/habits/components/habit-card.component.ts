import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
import { Glyph } from "../../../components/glyph.component";
import type { Habit } from "../../../lib/types";
import { DEFAULT_ICON } from "../utils/constants";
import { EDIT_PATH } from "../utils/paths";

/** Tap the card to log the habit; the pencil (hover on desktop, always on mobile) opens edit. */
@Component({
  selector: "app-habit-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Glyph],
  host: { class: "block relative group aspect-[5/4] sm:aspect-auto sm:w-56 sm:h-44" },
  template: `
    <button type="button" class="card !p-3 !pb-4 sm:!p-6 w-full h-full flex flex-col items-center justify-center sm:justify-start gap-1 sm:gap-2 sm:gap-2 text-center cursor-pointer transition-colors hover:border-indigo-300 dark:hover:border-indigo-600 active:scale-95" [class]="tint()" [attr.aria-label]="'Log ' + habit().name"     (click)="tap()">
      <span class="text-xs text-gray-500 dark:text-gray-400 truncate w-full px-5">{{ habit().name }}</span>
          <span class="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-gray-100" [class.habit-pop]="popping()" (animationend)="popping.set(false)" data-testid="habit-count">{{ habit().todayCount }}</span>
          <span class="sm:flex-1 min-h-0 flex items-center justify-center mb-2 sm:mb-0 text-3xl sm:text-4xl leading-none" [class.habit-pop]="popping()">{{ habit().icon || defaultIcon }}</span>
      <span class="flex flex-wrap justify-center gap-1 w-full min-h-2">
        @for (n of squares(); track n) {
          <span class="w-2 h-2 rounded-full bg-indigo-500" data-testid="habit-square"></span>
        }
        @for (n of missed(); track n) {
          <span class="w-2 h-2 rounded-full bg-red-500" data-testid="habit-missed"></span>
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

  protected readonly popping = signal(false);
  protected readonly defaultIcon = DEFAULT_ICON;

  protected tap() {
    this.popping.set(false);
    requestAnimationFrame(() => this.popping.set(true));
    this.log.emit();
  }

  protected readonly editPath = EDIT_PATH;
  protected squares() {
    return Array.from({ length: this.habit().todayCount }, (_, i) => i);
  }

  protected missed() {
    const { todayCount, missedDays } = this.habit();
    return Array.from({ length: todayCount ? 0 : Math.min(missedDays, MAX_MISSED_DOTS) }, (_, i) => i);
  }

  protected tint() {
    const { todayCount, missedDays } = this.habit();
    if (todayCount) return DONE_TINTS[Math.min(todayCount, DONE_TINTS.length) - 1];
    return missedDays ? MISSED_TINTS[Math.min(missedDays, MISSED_TINTS.length) - 1] : "";
  }
}

const MAX_MISSED_DOTS = 7;
const DONE_TINTS = [
  "bg-green-50 dark:bg-sky-500/20 dark:border-sky-500/40",
  "bg-green-100 dark:bg-sky-500/35 dark:border-sky-400/60",
  "bg-green-200 dark:bg-sky-500/50 dark:border-sky-400/80",
];
const MISSED_TINTS = [
  "bg-red-50 dark:bg-rose-500/20 dark:border-rose-500/40",
  "bg-red-100 dark:bg-rose-500/35 dark:border-rose-400/60",
  "bg-red-200 dark:bg-rose-500/50 dark:border-rose-400/80",
];
