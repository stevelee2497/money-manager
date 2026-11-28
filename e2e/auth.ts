import { createPrivateKey, generateKeyPairSync, sign } from "node:crypto";
import { environment } from "../frontend/src/environments/environment.development";

export const AUTH0_ORIGIN = `https://${environment.auth0Domain}`;
const KID = "e2e";
const HOUR = 3600;

// Generated once by the Playwright main process; workers and webServers inherit it through the environment.
if (!process.env.E2E_PRIVATE_KEY) {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  process.env.E2E_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
}
const privateKey = createPrivateKey(process.env.E2E_PRIVATE_KEY);

/** The public half, handed to the local backend as AUTH0_JWKS. */
export const jwks = () => JSON.stringify({ keys: [{ ...privateKey.export({ format: "jwk" }), kid: KID, alg: "RS256", use: "sig" }].map(({ d, p, q, dp, dq, qi, ...publicKey }) => publicKey) });

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

const signJwt = (claims: object) => {
  const data = `${base64url({ alg: "RS256", typ: "JWT", kid: KID })}.${base64url(claims)}`;
  return `${data}.${sign("RSA-SHA256", Buffer.from(data), privateKey).toString("base64url")}`;
};

/**
 * What the Auth0 SDK keeps in localStorage after a real login, so the app starts authenticated
 * and never redirects to Auth0. Mirrors @auth0/auth0-spa-js 2.x (cacheLocation "localstorage", refresh tokens).
 */
export const sessionFor = (sub: string) => {
  const { auth0ClientId: clientId, auth0Audience: audience } = environment;
  const now = Math.floor(Date.now() / 1000);
  const issuer = `${AUTH0_ORIGIN}/`;
  const scope = "openid profile email offline_access";
  const accessToken = signJwt({ iss: issuer, sub, aud: audience, scope, iat: now, exp: now + HOUR });
  const profile = { name: "E2E User", email: "e2e@example.com", sub };
  const idToken = signJwt({ ...profile, iss: issuer, aud: clientId, iat: now, exp: now + HOUR });
  const prefix = `@@auth0spajs@@::${clientId}`;
  const claims = { __raw: idToken, ...profile, iss: issuer, aud: clientId, iat: now, exp: now + HOUR };
  return {
    accessToken,
    cookie: { name: `auth0.${clientId}.is.authenticated`, value: "true" },
    storage: {
      [`${prefix}::${audience}::${scope}`]: { body: { access_token: accessToken, token_type: "Bearer", expires_in: HOUR, audience, scope, client_id: clientId, id_token: idToken, decodedToken: { claims, user: profile } }, expiresAt: now + HOUR },
      [`${prefix}::@@user@@`]: { id_token: idToken, decodedToken: { claims, user: profile } },
    },
  };
};
