import { test, expect } from "@playwright/test";

const apiPort = process.env.PLAYWRIGHT_API_PORT ?? "8000";

test.beforeAll(async ({ request }) => {
  await request.post(`http://127.0.0.1:${apiPort}/api/reset`, {
    headers: {
      Authorization: "Bearer test:alex-rivera:Alex Rivera",
    },
  });
  await request.put(`http://127.0.0.1:${apiPort}/api/preferences`, {
    headers: {
      Authorization: "Bearer test:alex-rivera:Alex Rivera",
    },
    data: { locale: "en-US" },
  });
});

test.beforeEach(async ({ page, request }) => {
  await request.put(`http://127.0.0.1:${apiPort}/api/preferences`, {
    headers: {
      Authorization: "Bearer test:alex-rivera:Alex Rivera",
    },
    data: { locale: "en-US" },
  });
  await page.addInitScript(() => {
    window.localStorage.setItem("accountable-locale", "en-US");
    sessionStorage.setItem(
      "accountable-test-session",
      JSON.stringify({
        id: "alex-rivera",
        name: "Alex Rivera",
        email: "alex@example.com",
      }),
    );
  });
});

test("dashboard loads sample data and navigation works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Won revenue")).toBeVisible();
  await page.getByRole("link", { name: "Organizations" }).click();
  await expect(
    page.getByRole("heading", { name: "Organizations" }),
  ).toBeVisible();
  await expect(page.getByText("Northwind Labs")).toBeVisible();
});

test("contacts status filter and detail navigation work", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Filter by status").selectOption("Customer");
  await expect(page.locator(".badge.customer").first()).toBeVisible();
  await page.locator("table tbody a").first().click();
  await expect(page.locator(".detail-grid")).toBeVisible();
  await expect(page.getByText(/Added by /).first()).toBeVisible();
  await expect(page.getByText(/Last changed by /).first()).toBeVisible();
});

test("global search finds organizations, contacts, and deals", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const search = page.getByLabel("Search all records");
  await search.fill("NORTH");
  await expect(page.getByText("Northwind Labs").first()).toBeVisible();
  await search.fill("AVA MOR");
  await expect(page.getByText("Ava Morgan").first()).toBeVisible();
  await search.fill("annual platform");
  await expect(page.getByText("Annual platform renewal").first()).toBeVisible();
});

test("language selection updates immediately and persists across sessions", async ({
  page,
  browser,
}) => {
  await page.goto("/dashboard");
  await page.evaluate(() => window.localStorage.removeItem("accountable-locale"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page
    .getByRole("button", { name: "Open menu for Alex Rivera" })
    .click();
  await page
    .getByRole("combobox", { name: "Language" })
    .selectOption("es-ES");
  await expect(page.locator("html")).toHaveAttribute("lang", "es-ES");
  await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "es-ES");

  await page
    .getByRole("button", { name: "Abrir menú de Alex Rivera" })
    .click();
  const preferenceSaved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/preferences") &&
      response.request().method() === "PUT",
  );
  await page
    .getByRole("combobox", { name: "Idioma" })
    .selectOption("ja-JP");
  await preferenceSaved;
  await expect(page.locator("html")).toHaveAttribute("lang", "ja-JP");
  await expect(
    page.getByRole("heading", { name: "ダッシュボード" }),
  ).toBeVisible();

  const secondDevice = await browser.newContext();
  try {
    const secondPage = await secondDevice.newPage();
    await secondPage.goto("/");
    await secondPage.evaluate(() => {
      localStorage.setItem("accountable-locale", "en-US");
      sessionStorage.setItem(
        "accountable-test-session",
        JSON.stringify({
          id: "alex-rivera",
          name: "Alex Rivera",
          email: "alex@example.com",
        }),
      );
    });
    await secondPage.reload();
    await expect(secondPage.locator("html")).toHaveAttribute("lang", "ja-JP");
    await expect(
      secondPage.getByRole("heading", { name: "ダッシュボード" }),
    ).toBeVisible();
  } finally {
    await secondDevice.close();
  }

  await page.getByRole("menuitem", { name: "サインアウト" }).click();
  await expect(
    page.getByRole("heading", { name: "Accountableにサインイン" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Alex Riveraとして続行" })
    .click();
  await expect(
    page.getByRole("heading", { name: "ダッシュボード" }),
  ).toBeVisible();
});

test("pre-sign-in locale survives login when no profile choice exists", async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: "ja-JP" });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
    await expect(
      page.getByRole("heading", { name: "Sign in to Accountable" }),
    ).toBeVisible();
    const localeSelector = page.getByLabel("Language");
    await localeSelector.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("lang", "es-ES");
    await page.getByRole("button", { name: "Continuar como Jordan Kim" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es-ES");
    await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("language switching preserves a half-filled form and page context", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/contacts");
  const statusFilter = page.locator(".toolbar select");
  await statusFilter.selectOption("Customer");
  await page.getByRole("button", { name: "Add contact" }).click();
  const nameInput = page.locator('input[name="name"]');
  await nameInput.fill("Unsaved localization check");
  await page.evaluate(() => window.scrollTo(0, 200));
  const scrollBeforeSwitch = await page.evaluate(() => window.scrollY);

  const dialog = page.getByRole("dialog");
  const localeSelector = dialog.locator(".locale-selector select");
  await localeSelector.selectOption("es-ES");
  await expect(page.locator("html")).toHaveAttribute("lang", "es-ES");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Añadir contacto" })).toBeVisible();
  await expect(nameInput).toHaveValue("Unsaved localization check");
  await expect(statusFilter).toHaveValue("Customer");
  expect(new URL(page.url()).pathname).toBe("/contacts");
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBeforeSwitch);

  await localeSelector.selectOption("ja-JP");
  await expect(page.locator("html")).toHaveAttribute("lang", "ja-JP");
  await expect(dialog.getByRole("heading", { name: "連絡先を追加" })).toBeVisible();
  await expect(nameInput).toHaveValue("Unsaved localization check");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
});

test("sign-out returns to the sign-in screen", async ({ page }) => {
  await page.goto("/dashboard");
  await page
    .getByRole("button", { name: "Open menu for Alex Rivera" })
    .click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in to Accountable" }),
  ).toBeVisible();
});

test("stale test session does not bypass Supabase sign-in", async ({ page }) => {
  await page.route("**/api/auth/config", (route) =>
    route.fulfill({
      json: {
        mode: "supabase",
        url: "https://example.supabase.co",
        publishable_key: "test-publishable-key",
      },
    }),
  );

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Sign in to Accountable" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("auth configuration errors are shown instead of loading forever", async ({
  page,
}) => {
  await page.route("**/api/auth/config", (route) =>
    route.fulfill({
      status: 503,
      json: { detail: "Supabase authentication is not configured." },
    }),
  );

  await page.goto("/");

  await expect(page.getByRole("alert")).toHaveText(
    "Supabase authentication is not configured.",
  );
});

test("pipeline renders six stages", async ({ page }) => {
  await page.goto("/pipeline");
  for (const stage of [
    "New",
    "Qualified",
    "Proposal",
    "Negotiation",
    "Won",
    "Lost",
  ]) {
    await expect(page.getByRole("heading", { name: stage })).toBeVisible();
  }
});

test("dashboard is usable across phone, tablet, and desktop widths", async ({
  page,
}) => {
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
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: "Dashboard" }),
    ).toBeVisible();
    await expect(page.getByText("Won revenue")).toBeVisible();
    await expect(page.locator(".dashboard-grid > .panel")).toHaveCount(6);

    const dimensions = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    expect(
      dimensions.documentWidth,
      `${viewport.name} has page-level horizontal overflow`,
    ).toBeLessThanOrEqual(dimensions.viewportWidth);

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
    expect(navigationLayout.direction).toBe(
      viewport.width <= 900 ? "row" : "column",
    );
  }
});

test("theme toggle applies across routes, persists, and supports keyboard use", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  const userMenu = page.getByRole("button", {
    name: "Open menu for Alex Rivera",
  });
  await expect(userMenu).toBeVisible();
  await userMenu.focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("menuitemradio", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  for (const route of ["/organizations", "/contacts", "/deals", "/pipeline"]) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  }

  await page.goto("/contacts");
  await page.locator("table tbody a").first().click();
  await expect(page.locator(".detail-grid")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await userMenu.click();
  await expect(
    page.getByRole("menuitemradio", { name: "Dark", exact: true }),
  ).toHaveAttribute("aria-checked", "true");

  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/dashboard");
  await expect(
    page.getByRole("button", { name: "Open menu for Alex Rivera" }),
  ).toBeVisible();
  const mobileLayout = await page.locator(".sidebar").evaluate((element) => {
    const nav = element.querySelector("nav");
    return {
      position: getComputedStyle(element).position,
      direction: nav ? getComputedStyle(nav).flexDirection : "missing",
    };
  });
  expect(mobileLayout.position).toBe("fixed");
  expect(mobileLayout.direction).toBe("row");

  for (const width of [1440, 900]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 800 });

    for (const mode of ["dark", "light"] as const) {
      await page.evaluate((targetMode) => {
        document.documentElement.dataset.theme = targetMode;
        window.localStorage.setItem("accountable-theme", targetMode);
        window.localStorage.setItem("accountable-theme-choice", targetMode);
      }, mode);

      await page.goto("/dashboard");
      await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
      await expect(
        page.getByRole("heading", { name: "Dashboard" }),
      ).toBeVisible();
      await page.screenshot({
        path: `docs/changes/dark-mode/dashboard-${width}-${mode}.png`,
        fullPage: true,
      });

      await page.goto("/pipeline");
      await expect(
        page.getByRole("heading", { name: "Pipeline" }),
      ).toBeVisible();
      await page.screenshot({
        path: `docs/changes/dark-mode/pipeline-${width}-${mode}.png`,
        fullPage: true,
      });
    }
  }

  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/dashboard");
  const dimensions = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(
    dimensions.viewportWidth,
  );
});
