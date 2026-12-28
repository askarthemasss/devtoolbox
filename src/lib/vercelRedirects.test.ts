import { describe, expect, it } from "vitest";
import config from "../../vercel.json";

describe("independent Vercel static hosting", () => {
  it("serves both public Vercel aliases without redirecting to Cloudflare", () => {
    expect(config).not.toHaveProperty("redirects");
    expect(config).not.toHaveProperty("routes");
  });
});
