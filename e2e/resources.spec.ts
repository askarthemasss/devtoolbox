import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("resources directory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/resources");
    await expect(page.getByRole("heading", { name: "Developer resources" })).toBeVisible();
  });

  test("shows a validation error for an invalid repository", async ({ page }) => {
    await page.getByLabel("GitHub repository").fill("not a repo");

    await expect(page.getByRole("alert")).toContainText("Enter a GitHub repository URL");
    await expect(page.getByLabel("GitHub repository")).toHaveAttribute("aria-invalid", "true");
  });

  test("generates tool links for a valid repository", async ({ page }) => {
    await page.getByLabel("GitHub repository").fill("https://github.com/facebook/react");

    const links = page.getByRole("list", { name: "Tool links for facebook/react" });
    await expect(links.getByRole("link")).toHaveCount(13);
    await expect(links.getByRole("link", { name: /GitDiagram/ })).toHaveAttribute(
      "href",
      "https://gitdiagram.com/facebook/react",
    );
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("filters resources by category", async ({ page }) => {
    await page.getByRole("button", { name: "Performance", exact: true }).click();

    await expect(page.getByRole("button", { name: "Performance", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("region", { name: "Performance" })).toBeVisible();
    await expect(page.getByRole("link", { name: /PageSpeed Insights/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Excalidraw/ })).toHaveCount(0);
  });

  test("category sections have whitespace-free heading ids", async ({ page }) => {
    const section = page.getByRole("region", { name: "IDE & Playgrounds" });
    await expect(section).toBeVisible();
    await expect(section).toHaveAttribute("aria-labelledby", "resources-ide-playgrounds");
    await expect(page.locator("#resources-ide-playgrounds")).toHaveText("IDE & Playgrounds");
  });

  test("shows an empty state when nothing matches", async ({ page }) => {
    await page.getByLabel("Search resources").fill("zzzz-no-such-tool");

    await expect(page.getByText(/No resources match/)).toBeVisible();
    await expect(page.getByText(/^0 of \d+ resources$/)).toBeVisible();
  });

  test("has no accessibility violations", async ({ page }) => {
    await expectNoAccessibilityViolations(page);
  });

  test("filters to the new AI categories", async ({ page }) => {
    await page.getByRole("button", { name: "AI Development Platforms", exact: true }).click();
    await expect(page.getByRole("region", { name: "AI Development Platforms" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Google Antigravity/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Grok Build/ })).toBeVisible();

    await page.getByRole("button", { name: "Personal AI Agents", exact: true }).click();
    await expect(page.getByRole("link", { name: /Meta Muse/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /OpenClaw/ })).toBeVisible();

    await page.getByRole("button", { name: "Free APIs", exact: true }).click();
    await expect(page.getByRole("link", { name: /^Groq/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /OpenRouter/ })).toBeVisible();
  });

  test("lists the social workbench exactly once under Free APIs and returns to that filter", async ({ page }) => {
    await page.getByRole("button", { name: "Free APIs", exact: true }).click();
    const group = page.getByRole("region", { name: "Free APIs" });
    const link = group.getByRole("link", { name: /Monid Free Social API/ });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", "/resources/free-apis/social");
    await link.click();
    await expect(page).toHaveURL(/\/resources\/free-apis\/social$/);
    await expect(page.getByRole("heading", { name: "Social data", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Free APIs", exact: true }).click();
    await expect(page.getByRole("button", { name: "Free APIs", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(group.getByRole("link", { name: /Monid Free Social API/ })).toBeVisible();
  });

  test("does not list the seasonal 2026 Dev Wrapped category", async ({ page }) => {
    await expect(page.getByText("93 resources · 16 categories")).toBeVisible();
    await expect(page.getByRole("button", { name: "2026 Dev Wrapped (seasonal)", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "2026 Dev Wrapped (seasonal)" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Google AI Studio Wrapped|LeetCode Rewind|Git Wrapped/ })).toHaveCount(0);
    await page.getByLabel("Search resources").fill("wrapped");
    await expect(page.getByText(/No resources match/)).toBeVisible();
  });
});

test.describe("retired homepage Wrapped section", () => {
  for (const width of [360, 1440]) {
    test(`does not render the seasonal section at ${width}px, even during its old season`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.clock.setFixedTime(new Date(2026, 11, 23, 12, 0, 0));
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "One toolbox. For people and agents." })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Start with a common job" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Find your 2026 Dev Wrapped" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: /Git Wrapped|LeetCode Rewind|DevWrapped\.26/ })).toHaveCount(0);
      await expect(page.getByText(/Seasonal · until 31 January 2027/)).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }

  test("retired resources do not appear in Quick Open or the Agent Hub", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quick open/ }).click();
    await page.getByRole("combobox", { name: "Search tools, MCP operations, resources, skills and security references" }).fill("Git Wrapped");
    await expect(page.getByText("No matching items")).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.goto("/agents?mode=reference&q=Git%20Wrapped#catalog");
    await expect(page.getByRole("searchbox", { name: "Search capabilities" })).toHaveValue("Git Wrapped");
    await expect(page.getByText(/No capabilities match/)).toBeVisible();
  });
});
