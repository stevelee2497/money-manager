import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal, type OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { EMPTY, catchError, finalize } from "rxjs";
import { Modal, ModalActions } from "../../../components/modal.component";
import { Api } from "../../../lib/api.service";
import type { Habit } from "../../../lib/types";
import { DEFAULT_ICON } from "../utils/constants";

@Component({
  selector: "app-habit-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Modal, ModalActions],
  template: `
    <app-modal [title]="habit() ? 'Edit Habit' : 'Add Habit'" [error]="error()" (close)="close.emit()">
      <div>
        <label class="form-label" for="habit-name">Name *</label>
        <input id="habit-name" [(ngModel)]="name" class="form-input" placeholder="Habit name" />
      </div>
      <div>
        <label class="form-label" for="habit-icon">Icon</label>
        <input id="habit-icon" [(ngModel)]="icon" class="form-input text-center text-5xl leading-none py-4" [placeholder]="defaultIcon" aria-label="Icon" />
      </div>
      <app-modal-actions [saving]="saving()" (cancel)="close.emit()" (save)="save()">
        @if (habit()) {
          <button class="btn-danger mr-auto" (click)="remove.emit()">Delete</button>
        }
      </app-modal-actions>
    </app-modal>
  `,
})
export class HabitModal implements OnInit {
  readonly habit = input<Habit | null>(null);
  readonly close = output();
  readonly saved = output();
  readonly remove = output();

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly defaultIcon = DEFAULT_ICON;
  protected readonly name = signal("");
  protected readonly icon = signal("");
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    this.name.set(this.habit()?.name ?? "");
    this.icon.set(this.habit()?.icon ?? "");
  }

  protected save() {
    const name = this.name().trim();
    if (!name) return this.error.set("Name is required.");
    this.error.set(null);
    this.saving.set(true);
    const body = { name, icon: this.icon().trim() || undefined };
    const habit = this.habit();
    const request = habit ? this.api.updateHabit(habit.id, body) : this.api.createHabit(body);
    request.pipe(catchError(() => EMPTY), finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.saved.emit());
  }
}
