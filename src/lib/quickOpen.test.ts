import { describe, expect, it } from "vitest";
import { resourceCategories, resources } from "@/data/resources";
import { dedupeResources, quickOpenResourceValue } from "./quickOpen";

describe("dedupeResources", () => {
  it("keeps a resource listed in two categories once, with both searchable", () => {
    const deduped = dedupeResources([
      { name: "Bundlephobia", description: "Size cost", url: "https://bundlephobia.com/", category: "Performance" },
      { name: "Bundlephobia", description: "Size cost", url: "https://bundlephobia.com/", category: "Packages & Dependencies" },
      { name: "Excalidraw", description: "Whiteboard", url: "https://excalidraw.com/", category: "Diagrams & Whiteboard" },
    ]);

    expect(deduped).toHaveLength(2);
    expect(deduped[0].categories).toEqual(["Performance", "Packages & Dependencies"]);
    expect(quickOpenResourceValue(deduped[0])).toContain("Packages & Dependencies");
  });

  it("covers the entire current resource directory and excludes retired seasonal links", () => {
    const categories = new Set(dedupeResources(resources).flatMap((r) => r.categories));
    expect(categories).toEqual(new Set(resourceCategories));
    expect(categories.has("2026 Dev Wrapped (seasonal)")).toBe(false);
    expect(dedupeResources(resources).some((item) => /Git Wrapped|LeetCode Rewind|DevWrapped\.26/i.test(item.name))).toBe(false);
  });
});
