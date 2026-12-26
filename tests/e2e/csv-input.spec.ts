import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
// Exercise private-workspace input controls against the isolated synthetic backend.
// Live Supabase persistence is verified separately in the signed-in browser.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/overview", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, mode: "supabase" } });
  });
});
for (const input of ["file", "paste"] as const)
  test(`imports the synthetic CSV through ${input} input`, async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Add transactions", exact: true })
      .click();
    const fixture = resolve("tests/fixtures/synthetic-transactions.csv");
    if (input === "file")
      await page.locator('input[type="file"]').setInputFiles(fixture);
    else {
      await page.getByText("Paste CSV instead", { exact: true }).click();
      await page
        .getByRole("textbox", { name: "CSV content", exact: true })
        .fill(readFileSync(fixture, "utf8"));
    }
    await page
      .getByRole("button", { name: "Preview transactions", exact: true })
      .click();
    await expect(
      page.getByText("20 rows found.", { exact: false }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Confirm import", exact: true })
      .click();
    await expect(
      page.getByText("Your money picture is ready.", { exact: false }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByText("2026-11-01 – 2026-12-24 · 1 account · 20 transactions", {
        exact: true,
      }),
    ).toBeVisible();
  });
