import { exports } from "cloudflare:workers";
import { SignJWT, importJWK } from "jose";
import privateJwk from "./fixtures/test-private-jwk.json";

const ISSUER = "https://test.auth0.local/";
const AUDIENCE = "https://test-api";

export type ApiResult<T = any> = { status: number; body: T };

export const tokenFor = async (sub: string) => new SignJWT({}).setProtectedHeader({ alg: "RS256", kid: "test" }).setSubject(sub).setIssuer(ISSUER).setAudience(AUDIENCE).setIssuedAt().setExpirationTime("1h").sign(await importJWK(privateJwk, "RS256"));

/** Calls the worker. `user` is the Auth0 sub to authenticate as; pass null for an anonymous request. */
export const api = async <T = any>(user: string | null, method: string, path: string, body?: unknown): Promise<ApiResult<T>> => {
  const headers: Record<string, string> = {};
  if (user) headers.Authorization = `Bearer ${await tokenFor(user)}`;
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await exports.default.fetch(`https://example.com/api${path}`, { method, headers, body: body === undefined || body instanceof FormData ? (body as FormData | undefined) : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : undefined) as T };
};
