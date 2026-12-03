import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, inject, input, model, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { EMPTY, catchError } from "rxjs";
import { Api } from "../lib/api.service";
import type { IconItem } from "../lib/types";
import { Icon } from "./icon.component";

@Component({
  selector: "app-icon-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: "block" },
  template: `
    @if (icons(); as icons) {
      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2">
        <div class="grid grid-cols-6 gap-1">
          @for (icon of icons; track icon.id) {
            <button type="button" [title]="icon.name" (click)="value.set(icon.value)" class="flex items-center justify-center p-1.5 rounded transition-colors" [class]="icon.value === value() ? 'bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-400' : 'hover:bg-gray-100 dark:hover:bg-gray-700'">
              <app-icon [value]="icon.value" emojiClass="text-xl leading-none" />
            </button>
          }
        </div>
      </div>
    } @else {
      <div class="py-4 text-center text-sm text-gray-400 dark:text-gray-500">Loading icons…</div>
    }
  `,
})
export class IconPicker implements OnInit {
  readonly group = input.required<"Wallet" | "Category">();
  readonly value = model("");

  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly icons = signal<IconItem[] | null>(null);

  ngOnInit() {
    this.api.getIcons(this.group()).pipe(catchError(() => EMPTY), takeUntilDestroyed(this.destroyRef)).subscribe((icons) => {
      const unique = icons.filter((icon, i) => icons.findIndex((other) => other.value === icon.value) === i);
      this.icons.set(unique);
      if (!this.value() && unique.length) this.value.set(unique[0].value);
    });
  }
}
