import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/config", (route) =>
    route.fulfill({ json: { mode: "supabase", aiConnected: false } }),
  );
  await page.route("**/api/overview", (route) =>
    route.fulfill({
      status: 401,
      json: {
        error: {
          code: "UNAUTHENTICATED",
          message: "Sign in to access your workspace.",
        },
      },
    }),
  );
});
test("shows server retry timing, preserves it after reload and makes no automatic resend", async ({
  page,
}) => {
  await page.clock.install();
  let calls = 0;
  await page.route("**/api/auth/login", (route) => {
    calls++;
    return route.fulfill({
      status: 429,
      headers: { "Retry-After": "120" },
      json: {
        error: {
          code: "SIGN_IN_APP_LIMIT",
          message: "Bachat Boss sign-in limit reached.",
          retryAfterSeconds: 120,
          requestId: "synthetic-ref",
        },
      },
    });
  });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("synthetic@example.com");
  await page
    .getByRole("button", { name: "Send sign-in link", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Bachat Boss sign-in limit reached." }),
  ).toContainText("Bachat Boss sign-in limit reached.");
  await expect(
    page.getByRole("button", { name: /Request another link in (2:00|1:5\d)/ }),
  ).toBeDisabled();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Request another link in/ }),
  ).toBeDisabled();
  expect(calls).toBe(1);
  await page.clock.fastForward(121000);
  await expect(
    page.getByRole("button", { name: "Send sign-in link", exact: true }),
  ).toBeEnabled();
  expect(calls).toBe(1);
});
test("clears a stale sent confirmation when a later request fails", async ({
  page,
}) => {
  await page.clock.install();
  let calls = 0;
  await page.route("**/api/auth/login", (route) => {
    calls++;
    return calls === 1
      ? route.fulfill({ json: { sent: true, retryAfterSeconds: 60 } })
      : route.fulfill({
          status: 429,
          json: {
            error: {
              code: "SIGN_IN_PROVIDER_LIMIT",
              message: "Supabase has limited sign-in emails.",
              retryAfterSeconds: 3600,
            },
          },
        });
  });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("synthetic@example.com");
  await page
    .getByRole("button", { name: "Send sign-in link", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "A sign-in link was sent.",
  );
  await page.clock.fastForward(61000);
  await page
    .getByRole("button", { name: "Send another sign-in link", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Supabase" }),
  ).toContainText("Supabase");
  await expect(
    page.getByText("A sign-in link was sent.", { exact: false }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Request another link in/ }),
  ).toBeDisabled();
  expect(calls).toBe(2);
});
