import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError, finalize } from "rxjs";
import { ConfirmDialog } from "../../../components/confirm-dialog.component";
import { Glyph } from "../../../components/glyph.component";
import { Icon } from "../../../components/icon.component";
import { Spinner } from "../../../components/spinner.component";
import { Api } from "../../../lib/api.service";
import { valueOf } from "../../../lib/resource";
import type { IconGroup, IconItem } from "../../../lib/types";
import { ADD_PATH, DELETE_PATH, EDIT_PATH, LOCK_PATH } from "../utils/paths";
import { IconModal } from "./icon-modal.component";

const SECTIONS: { title: string; empty: string; badge: string; groups: IconGroup[] }[] = [
  { title: "Wallet Icons", empty: "No wallet icons yet.", badge: "badge-blue", groups: ["Wallet", "General"] },
  { title: "Category Icons", empty: "No category icons yet.", badge: "badge-green", groups: ["Category", "General"] },
];

@Component({
  selector: "app-icon-library",
  imports: [ConfirmDialog, Glyph, Icon, Spinner, IconModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./icon-library.component.html",
})
export class IconLibrary {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly sections = SECTIONS;
  protected readonly paths = { add: ADD_PATH, edit: EDIT_PATH, delete: DELETE_PATH, lock: LOCK_PATH };
  protected readonly form = signal<{ icon: IconItem | null } | null>(null);
  protected readonly deleting = signal<IconItem | null>(null);
  protected readonly deleteMessage = computed(() => `Delete '${this.deleting()?.name}'?`);

  private readonly iconsResource = rxResource({ stream: () => this.api.getIcons() });
  protected readonly loading = computed(() => this.iconsResource.isLoading() && !this.iconsResource.hasValue());
  private readonly icons = computed(() => valueOf(this.iconsResource) ?? []);

  protected inGroups(groups: IconGroup[]) {
    return this.icons().filter((i) => groups.includes(i.group));
  }

  protected saved() {
    this.form.set(null);
    this.iconsResource.reload();
  }

  protected confirmDelete() {
    const deleting = this.deleting();
    if (!deleting) return;
    this.api.deleteIcon(deleting.id).pipe(catchError(() => EMPTY), finalize(() => this.deleting.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.iconsResource.reload());
  }
}
