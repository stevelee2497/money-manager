import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { Api } from "../../src/lib/api.service";

const setup = () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { api: TestBed.inject(Api), http: TestBed.inject(HttpTestingController) };
};

describe("Api", () => {
  it("getWallets: GET /wallets", () => {
    const { api, http } = setup();
    api.getWallets().subscribe();
    expect(http.expectOne("/wallets").request.method).toBe("GET");
  });

  it("createWallet: POST /wallets with the body", () => {
    const { api, http } = setup();
    api.createWallet({ name: "Cash" } as never).subscribe();
    const req = http.expectOne("/wallets");
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({ name: "Cash" });
  });

  it("updateWallet: PATCH /wallets/:id", () => {
    const { api, http } = setup();
    api.updateWallet("w1", { name: "Bank" }).subscribe();
    expect(http.expectOne("/wallets/w1").request.method).toBe("PATCH");
  });

  it("configureWallet: PUT /wallets/:id/config with the currency", () => {
    const { api, http } = setup();
    api.configureWallet("w1", "USD").subscribe();
    const req = http.expectOne("/wallets/w1/config");
    expect(req.request.method).toBe("PUT");
    expect(req.request.body).toEqual({ currency: "USD" });
  });

  it("deleteWallet: DELETE /wallets/:id", () => {
    const { api, http } = setup();
    api.deleteWallet("w1").subscribe();
    expect(http.expectOne("/wallets/w1").request.method).toBe("DELETE");
  });

  it("category endpoints use /categories", () => {
    const { api, http } = setup();
    api.getCategories().subscribe();
    api.createCategory({ name: "Food" } as never).subscribe();
    api.updateCategory("c1", { name: "Meals" }).subscribe();
    api.deleteCategory("c1").subscribe();
    expect(http.expectOne((r) => r.url === "/categories" && r.method === "GET")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/categories" && r.method === "POST")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/categories/c1" && r.method === "PATCH")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/categories/c1" && r.method === "DELETE")).toBeTruthy();
  });

  it("getTransactions: repeats array params and skips empty ones", () => {
    const { api, http } = setup();
    api.getTransactions({ walletIds: ["a", "b"], dateFrom: "2025-01-01", dateTo: "" } as never).subscribe();
    expect(http.expectOne("/transactions?walletIds=a&walletIds=b&dateFrom=2025-01-01").request.method).toBe("GET");
  });

  it("getSummary: GET /transactions/summary without a query string when no filters", () => {
    const { api, http } = setup();
    api.getSummary({}).subscribe();
    expect(http.expectOne("/transactions/summary").request.method).toBe("GET");
  });

  it("transaction and transfer writes", () => {
    const { api, http } = setup();
    api.createTransaction({} as never).subscribe();
    api.updateTransaction("t1", {}).subscribe();
    api.deleteTransaction("t1").subscribe();
    api.createTransfer({} as never).subscribe();
    expect(http.expectOne((r) => r.url === "/transactions" && r.method === "POST")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/transactions/t1" && r.method === "PATCH")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/transactions/t1" && r.method === "DELETE")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/transfers" && r.method === "POST")).toBeTruthy();
  });

  it("getIcons: adds the group only when given", () => {
    const { api, http } = setup();
    api.getIcons().subscribe();
    api.getIcons("food").subscribe();
    expect(http.expectOne("/icons").request.method).toBe("GET");
    expect(http.expectOne("/icons?group=food").request.method).toBe("GET");
  });

  it("icon writes", () => {
    const { api, http } = setup();
    api.createIcon({} as never).subscribe();
    api.updateIcon("i1", {}).subscribe();
    api.deleteIcon("i1").subscribe();
    expect(http.expectOne((r) => r.url === "/icons" && r.method === "POST")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/icons/i1" && r.method === "PATCH")).toBeTruthy();
    expect(http.expectOne((r) => r.url === "/icons/i1" && r.method === "DELETE")).toBeTruthy();
  });

  it("uploadIcon: POST /icons/upload as multipart with the file", () => {
    const { api, http } = setup();
    const file = new File(["x"], "icon.png", { type: "image/png" });
    api.uploadIcon(file).subscribe();
    const req = http.expectOne("/icons/upload");
    expect(req.request.method).toBe("POST");
    expect((req.request.body as FormData).get("file")).toBeInstanceOf(File);
  });
});
