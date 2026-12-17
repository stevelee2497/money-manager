import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, linkedSignal, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ConfirmDialog } from "../../components/confirm-dialog.component";
import { Glyph } from "../../components/glyph.component";
import { Icon } from "../../components/icon.component";
import { MultiSelectInput } from "../../components/multi-select-input.component";
import { SelectInput } from "../../components/select-input.component";
import { Pagination } from "../../components/pagination.component";
import { Spinner } from "../../components/spinner.component";
import { Api } from "../../lib/api.service";
import { DATE_RANGE, DATE_RANGE_OPTIONS, resolveDateRange, type Custom } from "../../lib/dateRanges";
import { formatAmount, formatDisplayDate, signedAmount } from "../../lib/format";
import { apiError } from "../../lib/http";
import { valueOf } from "../../lib/resource";
import type { Paged, Transaction, TransactionQuery, TransactionSummary, TransactionType, Wallet } from "../../lib/types";
import { CustomRangeModal } from "./components/custom-range-modal.component";
import { PieChart } from "./components/pie-chart.component";
import { TransactionModal } from "./components/transaction-modal.component";
import { TransferModal } from "./components/transfer-modal.component";
import { WalletModal } from "./components/wallet-modal.component";
import { PAGE_SIZE, TRANSACTION_TYPE } from "./utils/constants";

type TransactionsResult = Paged<Transaction> | undefined;
type SummaryResult = TransactionSummary | undefined;

const DEFAULT_RANGE: string = DATE_RANGE.thisYear;
const NO_CUSTOM: Custom = { from: null, to: null };
const ICON_PATHS = {
  edit: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  trash: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  plus: "M12 4v16m8-8H4",
  arrow: "M5 12h14m0 0l-6-6m6 6l-6 6",
  transfer: "M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l-4-4m4 4l4-4",
};

const isIncome = (type: string) => type.toLowerCase() === TRANSACTION_TYPE.income.toLowerCase();
const toggled = <T>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

@Component({
  selector: "app-wallets-page",
  imports: [ConfirmDialog, Glyph, Icon, MultiSelectInput, Pagination, SelectInput, Spinner, CustomRangeModal, PieChart, TransactionModal, TransferModal, WalletModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./wallets.component.html",
})
export class WalletsComponent {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly paths = ICON_PATHS;
  protected readonly types = TRANSACTION_TYPE;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly dateRangeOptions = DATE_RANGE_OPTIONS;
  protected readonly formatAmount = formatAmount;
  protected readonly formatDisplayDate = formatDisplayDate;
  protected readonly signedAmount = signedAmount;
  protected readonly isIncome = isIncome;

  protected readonly selected = signal<string[]>([]);
  protected readonly page = signal(1);
  protected readonly typeFilters = signal<TransactionType[]>([]);
  protected readonly categoryIds = signal<string[]>([]);
  protected readonly dateFilter = signal(DEFAULT_RANGE);
  private readonly appliedRange = signal(DEFAULT_RANGE);
  private readonly custom = signal<Custom>(NO_CUSTOM);
  private readonly actionError = signal<string | null>(null);

  protected readonly showCustomRange = signal(false);
  protected readonly walletForm = signal<{ wallet: Wallet | null } | null>(null);
  protected readonly transactionForm = signal<{ transaction: Transaction | null } | null>(null);
  protected readonly transferForm = signal<{ transfer: Transaction | null } | null>(null);
  protected readonly deletingWallet = signal<Wallet | null>(null);
  protected readonly deletingTransaction = signal<Transaction | null>(null);

  private readonly walletsResource = rxResource({ stream: () => this.api.getWallets() });
  private readonly categoriesResource = rxResource({ stream: () => this.api.getCategories() });
  protected readonly templatesResource = rxResource({ stream: () => this.api.getTemplateTransactions() });
  protected readonly templates = computed(() => valueOf(this.templatesResource) ?? []);
  private readonly transactionsResource = rxResource({ params: () => this.query(), stream: ({ params }) => this.api.getTransactions(params) });
  private readonly summaryResource = rxResource({
    params: () => ({ walletIds: this.walletIds() }),
    stream: ({ params }) => {
      const month = resolveDateRange(DATE_RANGE.thisMonth);
      return this.api.getSummary({ ...params, dateFrom: month.from ?? undefined, dateTo: month.to ?? undefined });
    },
  });

  // A resource drops its value while new params load; keep the last result so the list blurs instead of vanishing.
  private readonly lastTransactions = linkedSignal<TransactionsResult, TransactionsResult>({   source: () => valueOf(this.transactionsResource), computation: (result, previous) => result ?? previous?.value });
    private readonly lastSummary = linkedSignal<SummaryResult, SummaryResult>({ source: () => valueOf(this.summaryResource), computation: (result, previous) => result ?? previous?.value });

  protected readonly dateRange = computed(() => this.appliedRange() === DATE_RANGE.custom ? this.custom() : resolveDateRange(this.appliedRange()));
  private readonly walletIds = computed(() => (this.selected().length > 0 ? this.selected() : undefined));
  protected readonly selectedWallet = computed(() => (this.selected().length === 1 ? this.wallets().find((w) => w.id === this.selected()[0]) : undefined));
  protected readonly categoryOptions = computed(() => this.categories().map((c) => ({ value: c.id, label: c.name, icon: c.icon })));
  protected readonly deleteWalletMessage = computed(() => `Delete '${this.deletingWallet()?.name}'?`);
  protected readonly loading = computed(() => this.walletsResource.isLoading() && !this.walletsResource.hasValue());
  protected readonly wallets = computed(() => valueOf(this.walletsResource)?.wallets ?? []);
  protected readonly totalBalance = computed(() => valueOf(this.walletsResource)?.totalBalance ?? 0);
  protected readonly categories = computed(() => valueOf(this.categoriesResource) ?? []);
  protected readonly transactions = computed(() => this.lastTransactions()?.items ?? []);
  protected readonly total = computed(() => this.lastTransactions()?.total ?? 0);
  protected readonly loadingTransactions = computed(() => this.transactionsResource.isLoading());
  protected readonly summary = computed(() => ({ totalIncome: this.lastSummary()?.totalIncome ?? 0, totalExpense: this.lastSummary()?.totalExpense ?? 0 }));

  private readonly query = computed((): TransactionQuery => {
    const typeFilters = this.typeFilters();
    const categoryIds = this.categoryIds();
    const range = this.dateRange();
    const hasFilter = typeFilters.length > 0 || categoryIds.length > 0;
    return { page: this.page(), limit: PAGE_SIZE, walletIds: this.walletIds(), type: typeFilters.length === 1 ? typeFilters[0] : undefined, categoryIds: categoryIds.length > 0 ? categoryIds : undefined, dateFrom: range.from ?? undefined, dateTo: range.to ?? undefined, exclude: hasFilter ? "Transfer" : undefined };
  });
  protected readonly error = computed(() => {
    const walletsError = this.walletsResource.error();
    const transactionsError = this.transactionsResource.error();
    if (walletsError) return apiError(walletsError).message;
    if (transactionsError) return apiError(transactionsError).message;
    return this.actionError();
  });
  protected readonly deleteTransactionMessage = computed(() => {
    const t = this.deletingTransaction();
    return `Delete '${t?.note ?? t?.categoryName ?? "this transaction"}'?`;
  });

  private refresh() {
    this.actionError.set(null);
    this.walletsResource.reload();
    this.transactionsResource.reload();
    this.summaryResource.reload();
  }

  protected categoryIcon(t: Transaction) {
    return this.categories().find((c) => c.id === t.categoryId)?.icon;
  }

  protected walletIcon(id?: string) {
    return this.wallets().find((w) => w.id === id)?.icon;
  }

  protected transferTitle(t: Transaction) {
    const name = (id?: string) => this.wallets().find((w) => w.id === id)?.name ?? "Unknown";
    return `From ${name(t.fromWalletId)} to ${name(t.toWalletId)}`;
  }

  protected fallbackIcon(t: Transaction) {
    if (t.isTransfer) return "🔁";
    return isIncome(t.type) ? "💰" : "💸";
  }

  protected typeFilterClass(active: boolean) {
    return active ? "btn-primary btn-sm" : "btn-secondary btn-sm";
  }

  protected resetFilters() {
    this.typeFilters.set([]);
    this.categoryIds.set([]);
    this.dateFilter.set(DEFAULT_RANGE);
    this.appliedRange.set(DEFAULT_RANGE);
    this.custom.set(NO_CUSTOM);
    this.page.set(1);
  }

  protected selectAll() {
    this.selected.set([]);
    this.resetFilters();
  }

  protected toggleWallet(id: string) {
    this.selected.update((list) => toggled(list, id));
    this.resetFilters();
  }

  protected toggleType(type: TransactionType) {
    this.typeFilters.update((list) => toggled(list, type));
    this.page.set(1);
  }

  protected changeCategories(values: string[]) {
    this.categoryIds.set(values);
    this.page.set(1);
  }

  protected changeDateFilter(value: string) {
    this.dateFilter.set(value);
    if (value === DATE_RANGE.custom && this.appliedRange() !== DATE_RANGE.custom) return this.showCustomRange.set(true);
    this.appliedRange.set(value);
    this.page.set(1);
  }

  protected closeCustomRange() {
    this.showCustomRange.set(false);
    this.dateFilter.set(this.appliedRange());
  }

  protected applyCustomRange(value: Custom) {
    this.custom.set(value);
    this.appliedRange.set(this.dateFilter());
    this.showCustomRange.set(false);
    this.page.set(1);
  }

  protected openTransaction(t: Transaction) {
    if (t.isTransfer) this.transferForm.set({ transfer: t });
    else this.transactionForm.set({ transaction: t });
  }

  protected saveWallet() {
    this.walletForm.set(null);
    this.walletsResource.reload();
  }

  protected saveTransaction() {
    this.transactionForm.set(null);
    this.page.set(1);
    this.refresh();
  }

  protected saveTransfer() {
    this.transferForm.set(null);
    this.page.set(1);
    this.refresh();
  }

  protected requestDeleteTransaction(transaction: Transaction) {
    this.transactionForm.set(null);
    this.deletingTransaction.set(transaction);
  }

  protected deleteWallet() {
    const wallet = this.deletingWallet();
    if (!wallet) return;
    this.deletingWallet.set(null);
    this.api.deleteWallet(wallet.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.selected.update((list) => list.filter((x) => x !== wallet.id));
        this.refresh();
      },
      error: (error) => this.actionError.set(apiError(error).message),
    });
  }

  protected deleteTransaction() {
    const transaction = this.deletingTransaction();
    if (!transaction) return;
    this.deletingTransaction.set(null);
    this.api.deleteTransaction(transaction.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.refresh(),
      error: (error) => this.actionError.set(apiError(error).message),
    });
  }
}
