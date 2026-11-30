import { HttpErrorResponse, type HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { AuthService } from "@auth0/auth0-angular";
import { NEVER, catchError, switchMap, tap } from "rxjs";
import { environment } from "../environments/environment";
import { ToastService } from "./toast.service";
import type { ApiError } from "./types";

const NETWORK_ERROR: ApiError = { code: "NETWORK_ERROR", message: "Could not reach the server." };

/** The backend error body, or a generic error when the request never got a JSON answer. */
export const apiError = (error: unknown): ApiError => {
  const body = error instanceof HttpErrorResponse ? error.error : undefined;
  return body && typeof body.message === "string" ? (body as ApiError) : NETWORK_ERROR;
};

export const baseUrlInterceptor: HttpInterceptorFn = (req, next) => next(req.url.startsWith("/") ? req.clone({ url: `${environment.apiUrl}/api${req.url}` }) : req);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  return auth.getAccessTokenSilently({ authorizationParams: { audience: environment.auth0Audience } }).pipe(
    // A session without a refresh token (e.g. created before refresh tokens were enabled) can't renew: sign in again.
    catchError(() => auth.loginWithRedirect().pipe(switchMap(() => NEVER))),
    switchMap((token) => next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }))),
  );
};

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);
  return next(req).pipe(tap({ error: (error) => toasts.showError(apiError(error)) }));
};
