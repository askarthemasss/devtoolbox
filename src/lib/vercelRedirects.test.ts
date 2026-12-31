import { describe, expect, it } from "vitest";
import config from "../../vercel.json";

describe("independent Vercel static hosting", () => {
  it("serves both public Vercel aliases without redirecting to Cloudflare", () => {
    expect(config.redirects).toEqual([
      { source: "/social", destination: "/resources/free-apis/social", permanent: true },
    ]);
    expect(config).not.toHaveProperty("routes");
  });
});
