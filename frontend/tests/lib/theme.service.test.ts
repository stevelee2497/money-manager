import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeService } from "../../src/lib/theme.service";

describe("ThemeService", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("dark starts from the class on <html>", () => {
    document.documentElement.classList.add("dark");
    expect(TestBed.inject(ThemeService).dark()).toBe(true);
  });

  it("toggle switches to dark and saves the choice", () => {
    const service = TestBed.inject(ThemeService);
    service.toggle();
    expect(service.dark()).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("toggle switches back to light", () => {
    const service = TestBed.inject(ThemeService);
    service.toggle();
    service.toggle();
    expect(service.dark()).toBe(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");
  });
});
