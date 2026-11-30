import { inputBinding, outputBinding, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { Pagination } from "../../src/components/pagination.component";

const render = (currentPage: number, totalItems: number, pageSize: number, onPage: (p: number) => void = () => {}) => {
  const fixture = TestBed.createComponent(Pagination, {
    bindings: [
      inputBinding("currentPage", signal(currentPage)),
      inputBinding("totalItems", signal(totalItems)),
      inputBinding("pageSize", signal(pageSize)),
      outputBinding("pageChanged", onPage),
    ],
  });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

const buttons = (el: HTMLElement) => Array.from(el.querySelectorAll("button"));

describe("Pagination", () => {
  it("renders nothing when everything fits on one page", () => {
    expect(render(1, 10, 10).querySelector("button")).toBeNull();
  });

  it("shows the page summary", () => {
    expect(render(2, 25, 10).textContent).toContain("Page 2 of 3 (25 items)");
  });

  it("disables Prev on the first page and Next on the last", () => {
    const first = buttons(render(1, 30, 10));
    expect(first[0].disabled).toBe(true);
    expect(first.at(-1)!.disabled).toBe(false);
    const last = buttons(render(3, 30, 10));
    expect(last[0].disabled).toBe(false);
    expect(last.at(-1)!.disabled).toBe(true);
  });

  it("shows at most two pages either side of the current one", () => {
    const labels = buttons(render(5, 100, 10)).map((b) => b.textContent!.trim());
    expect(labels).toEqual(["← Prev", "3", "4", "5", "6", "7", "Next →"]);
  });

  it("emits the target page when a button is clicked", () => {
    const emitted: number[] = [];
    const el = render(2, 30, 10, (p) => emitted.push(p));
    const [prev, , , next] = buttons(el);
    prev.click();
    next.click();
    expect(emitted).toEqual([1, 3]);
  });
});
