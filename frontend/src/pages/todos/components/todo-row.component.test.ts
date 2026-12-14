import { inputBinding } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import type { Todo } from "../../../lib/types";
import { TodoRow } from "./todo-row.component";

const todo = (extra: Partial<Todo> = {}): Todo => ({ id: "1", title: "Pay rent", important: false, done: false, createdAt: "2026-01-01T00:00:00Z", ...extra });

const render = (value: Todo) => {
  const fixture = TestBed.createComponent(TodoRow, { bindings: [inputBinding("todo", () => value)] });
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const events: string[] = [];
  fixture.componentInstance.edit.subscribe(() => events.push("edit"));
  fixture.componentInstance.star.subscribe(() => events.push("star"));
  return { el, events, card: el.querySelector<HTMLElement>(".card")!, star: el.querySelector<HTMLButtonElement>("[aria-pressed]")! };
};

describe("TodoRow", () => {
  it("emits edit when the row is clicked", () => {
    const { card, events } = render(todo());
    card.click();
    expect(events).toEqual(["edit"]);
  });

  it("emits only star when the star is clicked", () => {
    const { star, events } = render(todo());
    star.click();
    expect(events).toEqual(["star"]);
  });

  it("shows the star pressed when important", () => {
    expect(render(todo()).star.getAttribute("aria-pressed")).toBe("false");
    expect(render(todo({ important: true })).star.getAttribute("aria-pressed")).toBe("true");
  });

  it("ignores clicks and disables the star while pending", () => {
    const { card, star, events } = render(todo({ pending: true }));
    card.click();
    expect(star.disabled).toBe(true);
    expect(events).toEqual([]);
  });
});
