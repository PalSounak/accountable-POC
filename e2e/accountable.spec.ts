import { test, expect } from "@playwright/test";

const apiPort = process.env.PLAYWRIGHT_API_PORT ?? "8000";

test.beforeAll(async ({ request }) => {
  await request.post(`http://127.0.0.1:${apiPort}/api/reset`);
});

test("dashboard loads sample data and navigation works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Won revenue")).toBeVisible();
  await page.getByRole("link", { name: "Organizations" }).click();
  await expect(page.getByRole("heading", { name: "Organizations" })).toBeVisible();
  await expect(page.getByText("Northwind Labs")).toBeVisible();
});

test("contacts status filter and detail navigation work", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Filter by status").selectOption("Customer");
  await expect(page.locator(".badge.customer").first()).toBeVisible();
  await page.locator("table tbody a").first().click();
  await expect(page.locator(".detail-grid")).toBeVisible();
});

test("pipeline renders six stages", async ({ page }) => {
  await page.goto("/pipeline");
  for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
    await expect(page.getByRole("heading", { name: stage })).toBeVisible();
  }
});

test("dashboard is usable across phone, tablet, and desktop widths", async ({ page }) => {
  const viewports = [
    { width: 320, height: 640, name: "small phone" },
    { width: 390, height: 844, name: "iPhone" },
    { width: 430, height: 932, name: "Android" },
    { width: 768, height: 1024, name: "iPad portrait" },
    { width: 900, height: 800, name: "compact navigation breakpoint" },
    { width: 901, height: 800, name: "desktop navigation breakpoint" },
    { width: 1024, height: 768, name: "iPad landscape" },
    { width: 1200, height: 800, name: "small desktop" },
    { width: 1439, height: 900, name: "two-column dashboard breakpoint" },
    { width: 1440, height: 900, name: "three-column dashboard breakpoint" },
    { width: 1920, height: 1080, name: "large desktop" },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Won revenue")).toBeVisible();
    await expect(page.locator(".dashboard-grid > .panel")).toHaveCount(6);

    const dimensions = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.documentWidth, `${viewport.name} has page-level horizontal overflow`).toBeLessThanOrEqual(dimensions.viewportWidth);

    const navigation = page.locator(".sidebar");
    await expect(navigation).toBeVisible();
    const navigationLayout = await navigation.evaluate((element) => {
      const nav = element.querySelector("nav");
      return {
        position: getComputedStyle(element).position,
        direction: nav ? getComputedStyle(nav).flexDirection : "missing",
      };
    });
    expect(navigationLayout.position).toBe("fixed");
    expect(navigationLayout.direction).toBe(viewport.width <= 900 ? "row" : "column");
  }
});
