import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError, finalize } from "rxjs";
import { ConfirmDialog } from "../../components/confirm-dialog.component";
import { Glyph } from "../../components/glyph.component";
import { Icon } from "../../components/icon.component";
import { Spinner } from "../../components/spinner.component";
import { Api } from "../../lib/api.service";
import { valueOf } from "../../lib/resource";
import type { Category, TransactionType } from "../../lib/types";
import { CategoryModal } from "./components/category-modal.component";
import { IconLibrary } from "./components/icon-library.component";
import { ADD_PATH, DELETE_PATH, EDIT_PATH, LOCK_PATH } from "./utils/paths";

const DEFAULT_ICON = "🏷️";

const SECTIONS: { type: TransactionType; title: string; empty: string; badge: string; circle: string }[] = [
  { type: "Income", title: "Income Categories", empty: "No income categories yet.", badge: "badge-green", circle: "bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400" },
  { type: "Expense", title: "Expense Categories", empty: "No expense categories yet.", badge: "badge-red", circle: "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400" },
];

@Component({
  selector: "app-categories-page",
  imports: [ConfirmDialog, Glyph, Icon, Spinner, CategoryModal, IconLibrary],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./categories.component.html",
})
export class CategoriesComponent {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly sections = SECTIONS;
  protected readonly defaultIcon = DEFAULT_ICON;
  protected readonly paths = { add: ADD_PATH, edit: EDIT_PATH, delete: DELETE_PATH, lock: LOCK_PATH };
  protected readonly form = signal<{ category: Category | null } | null>(null);
  protected readonly deleting = signal<Category | null>(null);
  protected readonly deleteMessage = computed(() => `Delete '${this.deleting()?.name}'?`);

  private readonly categoriesResource = rxResource({ stream: () => this.api.getCategories() });
  protected readonly loading = computed(() => this.categoriesResource.isLoading() && !this.categoriesResource.hasValue());
  private readonly categories = computed(() => valueOf(this.categoriesResource) ?? []);

  protected byType(type: TransactionType) {
    return this.categories().filter((c) => c.type === type);
  }

  protected saved() {
    this.form.set(null);
    this.categoriesResource.reload();
  }

  protected confirmDelete() {
    const deleting = this.deleting();
    if (!deleting) return;
    this.api.deleteCategory(deleting.id).pipe(catchError(() => EMPTY), finalize(() => this.deleting.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.categoriesResource.reload());
  }
}
