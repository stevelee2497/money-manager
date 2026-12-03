import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal, type OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError, finalize, map, of, switchMap } from "rxjs";
import { FormsModule } from "@angular/forms";
import { IconPicker } from "../../../components/icon-picker.component";
import { Modal, ModalActions } from "../../../components/modal.component";
import { SelectInput } from "../../../components/select-input.component";
import { Api } from "../../../lib/api.service";
import type { Category, TransactionType } from "../../../lib/types";

const TYPE_OPTIONS = [{ value: "Income", label: "Income" }, { value: "Expense", label: "Expense" }];
const DEFAULT_TYPE: TransactionType = "Expense";

@Component({
  selector: "app-category-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconPicker, Modal, ModalActions, SelectInput],
  template: `
    <app-modal [title]="category() ? 'Edit Category' : 'Add Category'" [error]="error()" (close)="close.emit()">
      <div>
        <label class="form-label">Name *</label>
        <input [(ngModel)]="name" class="form-input" placeholder="Category name" />
      </div>
      <div>
        <label class="form-label">Type</label>
        <app-select-input [(value)]="type" [options]="typeOptions" [disabled]="!!category()" />
        @if (category()) { <div class="text-xs text-gray-400 dark:text-gray-500 mt-1">Category type can only be chosen when the category is created.</div> }
      </div>
      <div>
        <label class="form-label">Icon</label>
        <app-icon-picker group="Category" [(value)]="icon" />
      </div>
      <div>
        <label class="form-label">New icon</label>
        <input [(ngModel)]="emoji" class="form-input" placeholder="e.g. 🍔" />
      </div>
      <app-modal-actions [saving]="saving()" (cancel)="close.emit()" (save)="save()" />
    </app-modal>
  `,
})
export class CategoryModal implements OnInit {
  readonly category = input<Category | null>(null);
  readonly close = output();
  readonly saved = output();

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly typeOptions = TYPE_OPTIONS;
  protected readonly name = signal("");
  protected readonly type = signal<string>(DEFAULT_TYPE);
  protected readonly icon = signal("");
  protected readonly emoji = signal("");
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit() {
    const category = this.category();
    this.name.set(category?.name ?? "");
    this.type.set(category?.type ?? DEFAULT_TYPE);
    this.icon.set(category?.icon ?? "");
  }

  protected save() {
    const name = this.name().trim();
    if (!name) return this.error.set("Name is required.");
    this.error.set(null);
    this.saving.set(true);
    const emoji = this.emoji().trim();
    const icon$ = emoji ? this.api.createIcon({ value: emoji, name, group: "General", sortOrder: 0 }).pipe(map(() => emoji)) : of(this.icon().trim() || undefined);
    const category = this.category();
    icon$.pipe(
      switchMap((icon) => (category ? this.api.updateCategory(category.id, { name, icon }) : this.api.createCategory({ name, type: this.type(), icon }))),
      catchError(() => EMPTY), finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.saved.emit());
  }
}
