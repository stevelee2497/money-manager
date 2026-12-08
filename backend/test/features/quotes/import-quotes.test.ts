import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("ImportQuotes", () => {
  it("QUOTES-IMPORT-001: missing token returns 401", async () => {
    const res = await api(null, "POST", "/quotes/import", { quotes: [{ text: "Keep going." }] });
    expect(res.status).toBe(401);
  });

  it("QUOTES-IMPORT-002: valid quotes return the imported count", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/quotes/import", { quotes: [{ text: "Keep going.", author: "Anon" }, { text: "Start small." }] });
    expect(res.status).toBe(200);
    expect(res.body.imported).toBe(2);
  });

  it("QUOTES-IMPORT-003: empty list returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/quotes/import", { quotes: [] });
    expect(res.status).toBe(400);
  });

  it("QUOTES-IMPORT-004: blank text returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/quotes/import", { quotes: [{ text: "   " }] });
    expect(res.status).toBe(400);
  });

  it("QUOTES-IMPORT-005: duplicate text is skipped", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    await api(user, "POST", "/quotes/import", { quotes: [{ text: "Duplicate quote." }] });
    const res = await api(user, "POST", "/quotes/import", { quotes: [{ text: "Duplicate quote." }, { text: "Second quote." }] });
    expect(res.body.imported).toBe(1);
  });
});
