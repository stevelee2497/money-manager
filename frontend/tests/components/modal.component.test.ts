import { inputBinding, outputBinding, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it, vi } from "vitest";
import { Modal, ModalActions } from "../../src/components/modal.component";

describe("Modal", () => {
  const render = (error: string | null = null) => {
    const onClose = vi.fn();
    const fixture = TestBed.createComponent(Modal, {
      bindings: [inputBinding("title", signal("Edit wallet")), inputBinding("error", signal(error)), outputBinding("close", onClose)],
    });
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, onClose };
  };

  it("shows the title", () => {
    expect(render().el.querySelector("h2")!.textContent).toBe("Edit wallet");
  });

  it("shows the error only when set", () => {
    expect(render().el.textContent).not.toContain("Name is required");
    expect(render("Name is required").el.textContent).toContain("Name is required");
  });

  it("emits close when the backdrop is clicked", () => {
    const { el, onClose } = render();
    (el.querySelector(".bg-black\\/40") as HTMLElement).click();
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("ModalActions", () => {
  const render = (saving: boolean, saveDisabled = false) => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const fixture = TestBed.createComponent(ModalActions, {
      bindings: [
        inputBinding("saving", signal(saving)),
        inputBinding("saveDisabled", signal(saveDisabled)),
        outputBinding("save", onSave),
        outputBinding("cancel", onCancel),
      ],
    });
    fixture.detectChanges();
    const [cancel, save] = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll("button"));
    return { cancel, save, onSave, onCancel };
  };

  it("emits save and cancel from their buttons", () => {
    const { cancel, save, onSave, onCancel } = render(false);
    save.click();
    cancel.click();
    expect(onSave).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("disables Save and shows progress while saving", () => {
    const { save } = render(true);
    expect(save.disabled).toBe(true);
    expect(save.textContent).toBe("Saving…");
  });

  it("disables Save when saveDisabled is set", () => {
    expect(render(false, true).save.disabled).toBe(true);
  });
});
