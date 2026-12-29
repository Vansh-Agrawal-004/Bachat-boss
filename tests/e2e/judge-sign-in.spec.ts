import { test, expect } from "@playwright/test";

test("judge password sign-in is separate from email cooldown and clears the password on failure and success", async ({
  page,
}) => {
  let authenticated = false;
  let passwordCalls = 0;
  await page.route("**/api/config", (route) =>
    route.fulfill({
      json: { mode: "supabase", aiConnected: false, judgeLoginEnabled: true },
    }),
  );
  await page.route("**/api/overview", async (route) => {
    if (!authenticated)
      return route.fulfill({
        status: 401,
        json: {
          error: {
            code: "UNAUTHENTICATED",
            message: "Sign in to access your money workspace.",
          },
        },
      });
    const response = await route.fetch();
    return route.fulfill({
      response,
      json: { ...(await response.json()), mode: "judge" },
    });
  });
  await page.route("**/api/auth/login", (route) =>
    route.fulfill({
      status: 429,
      json: {
        error: {
          code: "SIGN_IN_PROVIDER_LIMIT",
          message: "Email delivery is paused.",
          retryAfterSeconds: 120,
        },
      },
    }),
  );
  await page.route("**/api/auth/judge", async (route) => {
    passwordCalls++;
    const input = route.request().postDataJSON();
    if (input.password !== "synthetic-correct-password")
      return route.fulfill({
        status: 401,
        json: {
          error: {
            code: "INVALID_JUDGE_CREDENTIALS",
            message: "Judge email or password is incorrect.",
          },
        },
      });
    authenticated = true;
    return route.fulfill({ json: { signedIn: true } });
  });
  await page.route("**/api/auth/logout", (route) => {
    authenticated = false;
    return route.fulfill({ json: { signedOut: true } });
  });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("personal-synthetic@example.com");
  await page
    .getByRole("button", { name: "Send sign-in link", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Request another link in/ }),
  ).toBeDisabled();
  await page.getByText("Judge sign-in", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Judge email", exact: true })
    .fill("judge-synthetic@example.com");
  await page
    .getByLabel("Judge password", { exact: true })
    .fill("synthetic-wrong-password");
  await page
    .getByRole("button", { name: "Sign in as judge", exact: true })
    .click();
  await expect(
    page.getByText("Judge email or password is incorrect.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByLabel("Judge password", { exact: true })).toHaveValue(
    "",
  );
  await page
    .getByLabel("Judge password", { exact: true })
    .fill("synthetic-correct-password");
  await page
    .getByRole("button", { name: "Sign in as judge", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Small wins. Real progress." }),
  ).toBeVisible();
  await expect(
    page.getByText("Judge workspace · Synthetic data only · Shared progress"),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add transactions", exact: true })
    .click();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(
    page.getByText("This shared judge workspace accepts", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome to Bachat Boss." }),
  ).toBeVisible();
  await page.getByText("Judge sign-in", { exact: true }).click();
  await expect(page.getByLabel("Judge password", { exact: true })).toHaveValue(
    "",
  );
  expect(passwordCalls).toBe(2);
  expect(
    await page.evaluate(() =>
      Object.values(localStorage).some((value) =>
        value.includes("synthetic-correct-password"),
      ),
    ),
  ).toBe(false);
});

test("judge retry timing disables only the judge form", async ({ page }) => {
  await page.clock.install();
  await page.route("**/api/config", (route) =>
    route.fulfill({
      json: { mode: "supabase", aiConnected: false, judgeLoginEnabled: true },
    }),
  );
  await page.route("**/api/overview", (route) =>
    route.fulfill({
      status: 401,
      json: { error: { message: "Sign in to access your workspace." } },
    }),
  );
  await page.route("**/api/auth/judge", (route) =>
    route.fulfill({
      status: 429,
      json: {
        error: {
          code: "JUDGE_SIGN_IN_LIMIT",
          message: "Wait before trying again.",
          retryAfterSeconds: 60,
        },
      },
    }),
  );
  await page.goto("/");
  await page.getByText("Judge sign-in", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Judge email", exact: true })
    .fill("synthetic@example.com");
  await page
    .getByLabel("Judge password", { exact: true })
    .fill("synthetic-password");
  await page
    .getByRole("button", { name: "Sign in as judge", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Try again in/ }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Send sign-in link", exact: true }),
  ).toBeEnabled();
  await page.clock.fastForward(61_000);
  await expect(
    page.getByRole("button", { name: "Sign in as judge", exact: true }),
  ).toBeEnabled();
});
