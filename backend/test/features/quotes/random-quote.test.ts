import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("RandomQuote", () => {
  it("QUOTES-RANDOM-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/quotes/random");
    expect(res.status).toBe(401);
  });

  // The table is shared by every test, so the quote returned is not necessarily the one imported here.
  it("QUOTES-RANDOM-002: returns a quote once some exist", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    await api(user, "POST", "/quotes/import", { quotes: [{ text: "Random quote one.", author: "Anon" }] });
    const res = await api(user, "GET", "/quotes/random");
    expect(res.status).toBe(200);
    expect(res.body.id).toBeTruthy();
    expect(res.body.text).toBeTruthy();
  });
});
