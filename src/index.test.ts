import { describe, expect, it } from "vitest";
import app from "./index";

describe("api-unk-music worker", () => {
  it("exposes a health endpoint", async () => {
    const response = await app.fetch(new Request("https://api.example/health"), {
      CORS_ORIGINS: "https://sejaunk.app",
    } as never);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, service: "api-unk-music" });
  });

  it("answers CORS preflight without touching D1", async () => {
    const response = await app.fetch(
      new Request("https://api.example/api/artist-intakes", {
        method: "OPTIONS",
        headers: { origin: "https://sejaunk.app" },
      }),
      { CORS_ORIGINS: "https://sejaunk.app" } as never,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://sejaunk.app");
  });
});
