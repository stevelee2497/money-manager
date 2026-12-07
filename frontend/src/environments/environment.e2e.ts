// Replaces environment.ts for the Playwright run: the app talks to the local API started by e2e/api-server.mjs.
export const environment = {
  apiUrl: "http://localhost:8787",
  auth0Domain: "dev-stevenqt.us.auth0.com",
  auth0ClientId: "KowWTftDr3ZDF3g8ABWORCEmEIRmBvGS",
  auth0Audience: "https://jupiter-wallet-api",
};
