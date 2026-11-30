import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { AuthService } from "@auth0/auth0-angular";
import { of, throwError } from "rxjs";
import { describe, expect, it, vi } from "vitest";
import { environment } from "../../src/environments/environment";
import { Api } from "../../src/lib/api.service";
import { authInterceptor, baseUrlInterceptor, errorInterceptor } from "../../src/lib/http";
import { ToastService } from "../../src/lib/toast.service";

const setup = (auth: Partial<AuthService> = { getAccessTokenSilently: () => of("token-1") } as Partial<AuthService>) => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([baseUrlInterceptor, authInterceptor, errorInterceptor])), provideHttpClientTesting(), { provide: AuthService, useValue: auth }],
  });
  return { http: TestBed.inject(HttpClient), api: TestBed.inject(Api), controller: TestBed.inject(HttpTestingController), toasts: TestBed.inject(ToastService) };
};

describe("baseUrlInterceptor", () => {
  it("prefixes relative paths with the API base URL", () => {
    const { http, controller } = setup();
    http.get("/wallets").subscribe();
    controller.expectOne(`${environment.apiUrl}/api/wallets`).flush({});
  });

  it("leaves absolute URLs untouched", () => {
    const { http, controller } = setup();
    http.get("https://example.com/x").subscribe();
    controller.expectOne("https://example.com/x").flush({});
  });
});

describe("authInterceptor", () => {
  it("adds the bearer token", () => {
    const { http, controller } = setup();
    http.get("/wallets").subscribe();
    expect(controller.expectOne(`${environment.apiUrl}/api/wallets`).request.headers.get("Authorization")).toBe("Bearer token-1");
  });

  it("redirects to login and sends nothing when the token cannot be renewed", () => {
    const loginWithRedirect = vi.fn(() => of(undefined));
    const { http, controller } = setup({ getAccessTokenSilently: () => throwError(() => new Error("login_required")), loginWithRedirect } as unknown as Partial<AuthService>);
    http.get("/wallets").subscribe();
    expect(loginWithRedirect).toHaveBeenCalledOnce();
    controller.expectNone(`${environment.apiUrl}/api/wallets`);
  });
});

describe("errorInterceptor", () => {
  it("toasts the backend error and rethrows it", () => {
    const { http, controller, toasts } = setup();
    const onError = vi.fn();
    http.get("/wallets").subscribe({ error: onError });
    controller.expectOne(`${environment.apiUrl}/api/wallets`).flush({ traceId: "t-1", code: "NOT_FOUND", message: "Missing" }, { status: 404, statusText: "Not Found" });
    expect(onError).toHaveBeenCalledOnce();
    expect(toasts.toasts()).toMatchObject([{ code: "NOT_FOUND", message: "Missing", traceId: "t-1" }]);
  });

  it("toasts a generic message when the server is unreachable", () => {
    const { http, controller, toasts } = setup();
    http.get("/wallets").subscribe({ error: () => undefined });
    controller.expectOne(`${environment.apiUrl}/api/wallets`).error(new ProgressEvent("error"));
    expect(toasts.toasts()).toMatchObject([{ code: "NETWORK_ERROR" }]);
  });
});

describe("Api", () => {
  it("builds the query string, skipping empty values and repeating arrays", () => {
    const { api, controller } = setup();
    api.getTransactions({ page: 1, limit: 10, walletIds: ["a", "b"], type: undefined }).subscribe();
    controller.expectOne(`${environment.apiUrl}/api/transactions?page=1&limit=10&walletIds=a&walletIds=b`).flush({});
  });

  it("uploads the file as multipart form data", () => {
    const { api, controller } = setup();
    api.uploadIcon(new File(["x"], "icon.png")).subscribe();
    const req = controller.expectOne(`${environment.apiUrl}/api/icons/upload`);
    expect(req.request.method).toBe("POST");
    expect((req.request.body as FormData).get("file")).toBeInstanceOf(File);
  });
});
