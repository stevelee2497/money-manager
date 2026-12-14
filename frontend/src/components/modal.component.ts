import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { Glyph } from "./glyph.component";

/** Dialog shell. The body is projected; an `<app-modal-actions>` child becomes the footer. */
@Component({
  selector: "app-modal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  template: `
    <div class="fixed inset-0 z-40 flex items-center justify-center">
      <div class="absolute inset-0 bg-black/40 anim-fade" (click)="close.emit()"></div>
      <div class="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full mx-4 anim-modal" [class]="panelClass()" style="max-height: 90vh; overflow-y: auto">
        <h2 class="text-xl font-semibold text-center text-gray-900 dark:text-gray-100 mb-6">{{ title() }}</h2>
        @if (error()) {
          <div class="mb-3 rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">{{ error() }}</div>
        }
        <div class="space-y-4"><ng-content /></div>
        <ng-content select="app-modal-actions" />
      </div>
    </div>
  `,
})
export class Modal {
  readonly title = input.required<string>();
  readonly error = input<string | null>(null);
  readonly panelClass = input("max-w-md p-6");
  readonly close = output();
}

/** Standard Cancel / Save footer. Projected content (e.g. a Delete button with `mr-auto`) goes on the left. */
@Component({
  selector: "app-modal-actions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Glyph],
  host: { class: "flex justify-end gap-3 mt-5" },
  template: `
    <ng-content />
    <button class="btn-secondary" title="Cancel" aria-label="Cancel" (click)="cancel.emit()"><app-glyph [d]="closePath" /></button>
    <button class="btn-primary" [title]="saving() ? 'Saving…' : 'Save'" aria-label="Save" (click)="save.emit()" [disabled]="saving() || saveDisabled()"><app-glyph [d]="checkPath" /></button>
  `,
})
export class ModalActions {
  readonly saving = input(false);
  readonly saveDisabled = input(false);
  protected readonly closePath = "M6 18L18 6M6 6l12 12";
  protected readonly checkPath = "M5 13l4 4L19 7";
  readonly cancel = output();
  readonly save = output();
}
