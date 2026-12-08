import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError, finalize } from "rxjs";
import { ConfirmDialog } from "../../components/confirm-dialog.component";
import { Glyph } from "../../components/glyph.component";
import { Spinner } from "../../components/spinner.component";
import { Api } from "../../lib/api.service";
import { todayIso } from "../../lib/format";
import { valueOf } from "../../lib/resource";
import type { Habit } from "../../lib/types";
import { HabitCard } from "./components/habit-card.component";
import { HabitModal } from "./components/habit-modal.component";
import { ADD_PATH } from "./utils/paths";

@Component({
  selector: "app-habits-page",
  imports: [ConfirmDialog, Glyph, Spinner, HabitCard, HabitModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./habits.component.html",
})
export class HabitsComponent {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly addPath = ADD_PATH;
  protected readonly form = signal<{ habit: Habit | null } | null>(null);
  protected readonly deleting = signal<Habit | null>(null);
  protected readonly deleteMessage = computed(() => `Delete '${this.deleting()?.name}' and its logs?`);

  private readonly habitsResource = rxResource({ stream: () => this.api.getHabits(todayIso()) });
  protected readonly loading = computed(() => this.habitsResource.isLoading() && !this.habitsResource.hasValue());
  protected readonly habits = computed(() => valueOf(this.habitsResource) ?? []);

  private readonly quoteResource = rxResource({ stream: () => this.api.getRandomQuote() });
  protected readonly quote = computed(() => valueOf(this.quoteResource));

  protected log(habit: Habit) {
    this.bump(habit.id, 1);
    this.api
      .logHabit(habit.id, todayIso())
      .pipe(
        catchError(() => {
          this.bump(habit.id, -1);
          return EMPTY;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.habitsResource.reload());
  }

  private bump(id: Habit["id"], delta: number) {
    this.habitsResource.update((list) => list?.map((h) => (h.id === id ? { ...h, todayCount: h.todayCount + delta } : h)));
  }

  protected saved() {
    this.form.set(null);
    this.habitsResource.reload();
  }

  protected askDelete() {
    this.deleting.set(this.form()?.habit ?? null);
    this.form.set(null);
  }

  protected confirmDelete() {
    const deleting = this.deleting();
    if (!deleting) return;
    this.api.deleteHabit(deleting.id).pipe(catchError(() => EMPTY), finalize(() => this.deleting.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.habitsResource.reload());
  }
}
