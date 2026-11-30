import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastService } from "../../src/lib/toast.service";

describe("ToastService", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("showError adds a toast with the error details", () => {
    const service = TestBed.inject(ToastService);
    service.showError({ code: "NOT_FOUND", message: "Missing", traceId: "t1" });
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]).toMatchObject({ code: "NOT_FOUND", message: "Missing", traceId: "t1" });
  });

  it("showError removes the toast after 8 seconds", () => {
    const service = TestBed.inject(ToastService);
    service.showError({ code: "X", message: "Boom", traceId: "t2" });
    vi.advanceTimersByTime(7999);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);
  });

  it("dismiss removes only the given toast", () => {
    const service = TestBed.inject(ToastService);
    service.showError({ code: "A", message: "first", traceId: "t3" });
    service.showError({ code: "B", message: "second", traceId: "t4" });
    service.dismiss(service.toasts()[0].id);
    expect(service.toasts().map((t) => t.message)).toEqual(["second"]);
  });
});
