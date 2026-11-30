import { inputBinding, outputBinding, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "../../src/components/confirm-dialog.component";

const render = (visible: boolean) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  const fixture = TestBed.createComponent(ConfirmDialog, {
    bindings: [
      inputBinding("visible", signal(visible)),
      inputBinding("title", signal("Delete wallet?")),
      inputBinding("confirmLabel", signal("Remove")),
      outputBinding("confirm", onConfirm),
      outputBinding("cancel", onCancel),
    ],
  });
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, onConfirm, onCancel };
};

describe("ConfirmDialog", () => {
  it("renders nothing when not visible", () => {
    expect(render(false).el.textContent!.trim()).toBe("");
  });

  it("shows the title and confirm label", () => {
    const { el } = render(true);
    expect(el.textContent).toContain("Delete wallet?");
    expect(el.querySelector(".btn-danger")!.textContent).toBe("Remove");
  });

  it("emits confirm from the danger button", () => {
    const { el, onConfirm, onCancel } = render(true);
    (el.querySelector(".btn-danger") as HTMLElement).click();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("emits cancel from the Cancel button and the backdrop", () => {
    const { el, onCancel } = render(true);
    (el.querySelector(".btn-secondary") as HTMLElement).click();
    (el.querySelector(".bg-black\\/40") as HTMLElement).click();
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
