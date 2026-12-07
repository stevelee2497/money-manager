import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { finalize } from "rxjs";
import { FormsModule } from "@angular/forms";
import { CurrencyInput } from "../../../components/currency-input.component";
import { Modal, ModalActions } from "../../../components/modal.component";
import { SelectInput } from "../../../components/select-input.component";
import { Api } from "../../../lib/api.service";
import { apiError } from "../../../lib/http";
import { todayIso } from "../../../lib/format";
import type { Transaction, Wallet } from "../../../lib/types";
import { SELECT_WALLET_OPTION, optionalText, walletOption } from "../utils/constants";

@Component({
  selector: "app-transfer-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CurrencyInput, Modal, ModalActions, SelectInput],
  template: `
    <app-modal [title]="transfer() ? 'Edit Transfer' : 'Transfer Funds'" [error]="error()" (close)="close.emit()">
      <div class="grid grid-cols-2 gap-3">
        <div class="min-w-0">
          <label class="form-label">From Wallet *</label>
          <app-select-input [value]="fromId()" (valueChange)="changeFrom($event)" [options]="optionsExcluding(toId())" />
        </div>
        <div class="min-w-0">
          <label class="form-label">To Wallet *</label>
          <app-select-input [(value)]="toId" [options]="optionsExcluding(fromId())" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="min-w-0">
          <label class="form-label">Amount *</label>
          <app-currency-input [(value)]="amount" />
        </div>
        <div class="min-w-0">
          <label class="form-label">Date *</label>
          <input class="form-input" type="date" [(ngModel)]="date" />
        </div>
      </div>
      <div>
        <label class="form-label">Note</label>
        <input class="form-input" placeholder="Optional description" [(ngModel)]="note" />
      </div>
      <app-modal-actions [saving]="saving()" [saveDisabled]="noTargets()" (cancel)="close.emit()" (save)="save()" />
    </app-modal>
  `,
})
export class TransferModal implements OnInit {
  readonly wallets = input.required<Wallet[]>();
  readonly defaultFromId = input("");
  readonly transfer = input<Transaction | null>(null);
  readonly close = output();
  readonly saved = output();

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly fromId = signal("");
  protected readonly toId = signal("");
  protected readonly amount = signal(0);
  protected readonly date = signal(todayIso());
  protected readonly note = signal("");
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly noTargets = computed(() => !this.wallets().some((w) => w.id !== this.fromId()));

  ngOnInit() {
    const t = this.transfer();
    this.fromId.set(t?.fromWalletId ?? this.defaultFromId());
    this.toId.set(t?.toWalletId ?? "");
    this.amount.set(t?.amount ?? 0);
    this.date.set(t?.date ?? todayIso());
    this.note.set(t?.note ?? "");
  }

  protected optionsExcluding(id: string) {
    return [SELECT_WALLET_OPTION, ...this.wallets().filter((w) => w.id !== id).map(walletOption)];
  }

  protected changeFrom(id: string) {
    this.fromId.set(id);
    if (id === this.toId()) this.toId.set("");
  }

  private validate() {
    if (!this.fromId()) return "Select a source wallet.";
    if (!this.toId()) return "Select a destination wallet.";
    if (this.amount() <= 0) return "Amount must be greater than zero.";
    if (!this.date()) return "Date is required.";
    return null;
  }

  protected save() {
    const invalid = this.validate();
    this.error.set(invalid);
    if (invalid) return;
    this.saving.set(true);
    const body = { fromWalletId: this.fromId(), toWalletId: this.toId(), amount: this.amount(), date: this.date(), note: optionalText(this.note()) };
    const transfer = this.transfer();
    const request = transfer?.transferId ? this.api.updateTransfer(transfer.transferId, body) : this.api.createTransfer(body);
    request.pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.saved.emit(),
      error: (error) => this.error.set(apiError(error).message),
    });
  }
}
