import { signal, twoWayBinding } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { CurrencyInput } from "../../src/components/currency-input.component";

const render = (initial = 0) => {
  const value = signal(initial);
  const fixture = TestBed.createComponent(CurrencyInput, { bindings: [twoWayBinding("value", value)] });
  fixture.detectChanges();
  const field = (fixture.nativeElement as HTMLElement).querySelector("input")!;
  const type = (text: string) => {
    field.value = text;
    field.dispatchEvent(new Event("input"));
    fixture.detectChanges();
  };
  return { value, field, type };
};

describe("CurrencyInput", () => {
  it("shows the value with thousands separators", () => {
    expect(render(1234567).field.value).toBe("1,234,567");
  });

  it("shows zero as empty", () => {
    expect(render(0).field.value).toBe("");
  });

  it("typing digits updates the value and reformats the field", () => {
    const { value, field, type } = render();
    type("1500");
    expect(value()).toBe(1500);
    expect(field.value).toBe("1,500");
  });

  it("strips non-digit characters", () => {
    const { value, field, type } = render(12);
    type("12abc");
    expect(value()).toBe(12);
    expect(field.value).toBe("12");
  });

  it("clearing the field sets the value to 0", () => {
    const { value, type } = render(50);
    type("");
    expect(value()).toBe(0);
  });
});
