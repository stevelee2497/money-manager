import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { takeUntilDestroyed, rxResource } from "@angular/core/rxjs-interop";
import { finalize } from "rxjs";
import { FormsModule } from "@angular/forms";
import { CurrencyInput } from "../../../components/currency-input.component";
import { Glyph } from "../../../components/glyph.component";
import { Icon } from "../../../components/icon.component";
import { Modal, ModalActions } from "../../../components/modal.component";
import { SelectInput, type SelectOption } from "../../../components/select-input.component";
import { Api } from "../../../lib/api.service";
import { apiError } from "../../../lib/http";
import { formatCompactAmount, todayIso } from "../../../lib/format";
import { valueOf } from "../../../lib/resource";
import type { Category, Transaction, TransactionType, Wallet } from "../../../lib/types";
import { TRANSACTION_TYPE, optionalText, walletOption } from "../utils/constants";

const TYPE_OPTIONS: SelectOption[] = [{ value: TRANSACTION_TYPE.income, label: "💰 Income" }, { value: TRANSACTION_TYPE.expense, label: "💸 Expense" }];
const NO_CATEGORY: SelectOption = { value: "", label: "Select category" };

@Component({
  selector: "app-transaction-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CurrencyInput, Glyph, Icon, Modal, ModalActions, SelectInput],
  template: `
    <app-modal [title]="transaction() ? 'Edit Transaction' : 'Add Transaction'" [error]="error()" panelClass="max-w-md p-4 md:p-6" (close)="close.emit()">
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="form-label">Amount *</label>
          <app-currency-input [(value)]="amount" />
        </div>
        <div>
          <label class="form-label">Date *</label>
          <input class="form-input" type="date" [(ngModel)]="date" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="form-label">Type</label>
          <app-select-input [value]="type()" (valueChange)="changeType($event)" [options]="typeOptions" />
        </div>
        <div>
          <label class="form-label">Category *</label>
          <app-select-input [(value)]="categoryId" [options]="categoryOptions()" />
        </div>
      </div>
      <div>
        <label class="form-label">Note</label>
        <textarea class="form-input" rows="2" placeholder="Optional description" [(ngModel)]="note"></textarea>
      </div>
      <div>
        <label class="form-label">Wallet</label>
        <app-select-input [(value)]="walletId" [options]="walletOptions()" />
      </div>
      @if (templates().length) {
        <div class="flex flex-wrap gap-2">
          @for (t of templates(); track t.id) {
            <div class="relative overflow-hidden rounded-lg">
              <button type="button" class="btn-secondary btn-sm flex items-center gap-1" (click)="apply(t)">
                <app-icon [value]="t.category.icon" />
                <span>{{ t.category.name }}</span>
                @if (t.note) { <span class="italic text-gray-500 dark:text-gray-400">{{ t.note }}</span> }
                <span class="text-gray-500 dark:text-gray-400">{{ t.wallet.name }}</span>
                <span class="font-medium" [class]="t.type === 'Income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'">{{ formatCompactAmount(t.amount) }}</span>
                <span class="w-4"></span>
              </button>
              <button type="button" class="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-bl-lg bg-red-500 text-lg leading-none text-white hover:bg-red-600" aria-label="Delete template" (click)="deleteTemplate(t.id)">×</button>
            </div>
          }
        </div>
      }
      @if (info()) {
        <p class="text-sm text-green-600 dark:text-green-400">{{ info() }}</p>
      }
      <app-modal-actions [saving]="saving()" (cancel)="close.emit()" (save)="save()">
        @if (transaction(); as transaction) {
          <button class="btn-danger mr-auto" title="Delete" aria-label="Delete" (click)="delete.emit(transaction)"><app-glyph [d]="trashPath" /></button>
          <button class="btn-secondary" title="Save as template" aria-label="Save as template" (click)="saveTemplate()"><app-glyph [d]="bookmarkPath" /></button>
        }
      </app-modal-actions>
    </app-modal>
  `,
})
export class TransactionModal implements OnInit {
  readonly transaction = input<Transaction | null>(null);
  readonly wallets = input.required<Wallet[]>();
  readonly categories = input.required<Category[]>();
  readonly defaultWalletId = input("");
  readonly close = output();
  readonly saved = output();
  readonly delete = output<Transaction>();

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly typeOptions = TYPE_OPTIONS;
  protected readonly trashPath = "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16";
  protected readonly bookmarkPath = "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z";
  protected readonly amount = signal(0);
  protected readonly type = signal<TransactionType>(TRANSACTION_TYPE.expense);
  protected readonly date = signal(todayIso());
  protected readonly note = signal("");
  protected readonly categoryId = signal("");
  protected readonly walletId = signal("");
  protected readonly error = signal<string | null>(null);
  protected readonly info = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly categoryOptions = computed(() => [NO_CATEGORY, ...this.categories().filter((c) => this.sameType(c, this.type())).map((c) => ({ value: c.id, label: c.name, icon: c.icon }))]);
  protected readonly walletOptions = computed(() => this.wallets().map(walletOption));
  private readonly templatesResource = rxResource({ params: () => (this.transaction() ? undefined : true), stream: () => this.api.getTemplateTransactions() });
  protected readonly templates = computed(() =>
    (valueOf(this.templatesResource) ?? []).flatMap((t) => {
      const category = this.categories().find((c) => c.id === t.categoryId);
      const wallet = this.wallets().find((w) => w.id === t.walletId);
      return category && wallet ? [{ ...t, category, wallet }] : [];
    }),
  );
  protected readonly formatCompactAmount = formatCompactAmount;

  ngOnInit() {
    const t = this.transaction();
    this.amount.set(t?.amount ?? 0);
    this.type.set(t?.type ?? TRANSACTION_TYPE.expense);
    this.date.set(t?.date ?? todayIso());
    this.note.set(t?.note ?? "");
    this.categoryId.set(t?.categoryId ?? "");
    this.walletId.set(t?.walletId ?? this.defaultWalletId());
  }

  protected apply(t: { amount: number; type: TransactionType; note?: string; category: Category; wallet: Wallet }) {
    this.amount.set(t.amount);
    this.type.set(t.type);
    this.categoryId.set(t.category.id);
    this.note.set(t.note ?? "");
    this.walletId.set(t.wallet.id);
  }

  protected deleteTemplate(id: string) {
    this.api.deleteTemplateTransaction(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => this.templatesResource.reload(), error: (error) => this.error.set(apiError(error).message) });
  }

  protected saveTemplate() {
    const invalid = this.validate();
    this.error.set(invalid);
    this.info.set(null);
    if (invalid) return;
    this.api.createTemplateTransaction(this.body()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => this.info.set("Template saved"), error: (error) => this.error.set(apiError(error).message) });
  }

  private body() {
    return { walletId: this.walletId(), amount: this.amount(), type: this.type(), note: optionalText(this.note()), categoryId: this.categoryId() };
  }

  private sameType(category: Category, type: string) {
    return category.type.toLowerCase() === type.toLowerCase();
  }

  protected changeType(value: string) {
    const next = value as TransactionType;
    this.type.set(next);
    if (!this.categories().some((c) => c.id === this.categoryId() && this.sameType(c, next))) this.categoryId.set("");
  }

  private validate() {
    if (this.amount() <= 0) return "Amount must be greater than zero.";
    if (!this.date()) return "Date is required.";
    if (!this.categoryId()) return "Category is required.";
    if (!this.walletId()) return "Wallet is required.";
    return null;
  }

  protected save() {
    const invalid = this.validate();
    this.error.set(invalid);
    if (invalid) return;
    this.saving.set(true);
    const body = { ...this.body(), date: this.date() };
    const transaction = this.transaction();
    const request = transaction ? this.api.updateTransaction(transaction.id, body) : this.api.createTransaction(body);
    request.pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.saved.emit(),
      error: (error) => this.error.set(apiError(error).message),
    });
  }
}
