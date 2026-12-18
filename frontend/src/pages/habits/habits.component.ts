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
import { LONG_PRESS_MS, MOVE_TOLERANCE_PX } from "./utils/drag";
import { move } from "./utils/move";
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

  protected readonly dragId = signal<Habit["id"] | null>(null);

  /** Long-press a card to lift it, then slide over another card to reorder; the order is saved on release. */
  protected pressStart(event: PointerEvent, id: Habit["id"]) {
    if (!event.isPrimary || event.button > 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const timer = setTimeout(() => lift(), LONG_PRESS_MS);
    const cleanup = () => {
      clearTimeout(timer);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      document.removeEventListener("touchmove", blockScroll);
    };
    const blockScroll = (e: Event) => e.preventDefault();
    const lift = () => {
      this.dragId.set(id);
      document.addEventListener("touchmove", blockScroll, { passive: false });
    };
    const onMove = (e: PointerEvent) => {
      if (!this.dragId()) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_TOLERANCE_PX) cleanup();
        return;
      }
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-habit-id]")?.dataset["habitId"];
      if (target && target !== id) this.moveTo(id, target);
    };
    const onUp = () => {
      const dragged = this.dragId();
      cleanup();
      if (!dragged) return;
      this.dragId.set(null);
      // The release also fires a click on the card, which must not log the habit.
      const swallow = (e: Event) => e.stopPropagation();
      document.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", swallow, true));
      this.saveOrder();
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
  }

  private moveTo(id: Habit["id"], targetId: Habit["id"]) {
    const list = this.habits();
    this.habitsResource.set(move(list, list.findIndex((h) => h.id === id), list.findIndex((h) => h.id === targetId)));
  }

  private saveOrder() {
    this.api
      .reorderHabits(this.habits().map((h) => h.id))
      .pipe(
        catchError(() => {
          this.habitsResource.reload();
          return EMPTY;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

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
