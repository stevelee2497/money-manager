import { inputBinding, signal, twoWayBinding } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { SelectInput } from "../../src/components/select-input.component";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

const render = (initial = "", disabled = false) => {
  const value = signal(initial);
  const fixture = TestBed.createComponent(SelectInput, {
    bindings: [twoWayBinding("value", value), inputBinding("options", signal(OPTIONS)), inputBinding("disabled", signal(disabled))],
  });
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { value, el, fixture, trigger: () => el.querySelector("button")! };
};

describe("SelectInput", () => {
  it("shows the placeholder when nothing is selected", () => {
    expect(render().trigger().textContent).toContain("Select…");
  });

  it("shows the label of the selected option", () => {
    expect(render("b").trigger().textContent).toContain("Beta");
  });

  it("lists the options only while open", () => {
    const { el, fixture, trigger } = render();
    expect(el.querySelectorAll("button")).toHaveLength(1);
    trigger().click();
    fixture.detectChanges();
    expect(el.querySelectorAll("button")).toHaveLength(1 + OPTIONS.length);
  });

  it("picking an option sets the value and closes the list", () => {
    const { value, el, fixture, trigger } = render();
    trigger().click();
    fixture.detectChanges();
    el.querySelectorAll("button")[2].click();
    fixture.detectChanges();
    expect(value()).toBe("b");
    expect(el.querySelectorAll("button")).toHaveLength(1);
  });

  it("disables the trigger when disabled", () => {
    expect(render("", true).trigger().disabled).toBe(true);
  });
});
