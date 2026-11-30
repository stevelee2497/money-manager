import { inputBinding, signal, twoWayBinding } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { MultiSelectInput } from "../../src/components/multi-select-input.component";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
];

const render = (initial: string[] = []) => {
  const values = signal(initial);
  const fixture = TestBed.createComponent(MultiSelectInput, {
    bindings: [twoWayBinding("values", values), inputBinding("options", signal(OPTIONS)), inputBinding("placeholder", signal("All wallets"))],
  });
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const open = () => {
    el.querySelector("button")!.click();
    fixture.detectChanges();
  };
  const click = (label: string) => {
    Array.from(el.querySelectorAll("button")).find((b) => b.textContent!.includes(label))!.click();
    fixture.detectChanges();
  };
  return { values, el, open, click };
};

describe("MultiSelectInput", () => {
  it("shows the placeholder when nothing is selected", () => {
    expect(render().el.textContent).toContain("All wallets");
  });

  it("shows the label for one selection and a count for several", () => {
    expect(render(["b"]).el.textContent).toContain("Beta");
    expect(render(["a", "c"]).el.textContent).toContain("2 selected");
  });

  it("clicking an option toggles it", () => {
    const { values, open, click } = render(["a"]);
    open();
    click("Beta");
    expect(values()).toEqual(["a", "b"]);
    click("Alpha");
    expect(values()).toEqual(["b"]);
  });

  it("Clear all empties the selection and is hidden when empty", () => {
    const { values, el, open, click } = render(["a", "b"]);
    open();
    click("Clear all");
    expect(values()).toEqual([]);
    expect(el.textContent).not.toContain("Clear all");
  });
});
