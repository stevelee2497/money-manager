import { createMiddleware } from "hono/factory";
import { createLocalJWKSet, createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import { endTime, startTime } from "hono/timing";
import { unauthorized } from "./errors";
import type { AppEnv } from "./types";

let remoteKeys: ReturnType<typeof createRemoteJWKSet> | undefined;

const JWKS_TTL_SECONDS = 3600;

// New isolates start with an empty key cache; the edge cache keeps them from calling Auth0 each time.
const cachedFetch = (url: string, options: RequestInit) => fetch(url, { ...options, cf: { cacheEverything: true, cacheTtl: JWKS_TTL_SECONDS } });

/** AUTH0_JWKS is only ever set by the test setup; in production keys come from the Auth0 tenant. */
const keysFor = (env: Env) => env.AUTH0_JWKS ? createLocalJWKSet(JSON.parse(env.AUTH0_JWKS)) : (remoteKeys ??= createRemoteJWKSet(new URL(`https://${env.AUTH0_DOMAIN}/.well-known/jwks.json`), { cacheMaxAge: JWKS_TTL_SECONDS * 1000, [customFetch]: cachedFetch }));

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw unauthorized();
  startTime(c, "auth");
  const result = await jwtVerify(token, keysFor(c.env), { issuer: `https://${c.env.AUTH0_DOMAIN}/`, audience: c.env.AUTH0_AUDIENCE, algorithms: ["RS256"] }).catch(() => undefined);
  endTime(c, "auth");
  if (!result?.payload.sub) throw unauthorized();
  c.set("userId", result.payload.sub);
  await next();
});
