import { test, expect } from "@playwright/test";
test("sample import → evidence → quest → one-time XP", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore with sample data" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByText("20 rows found.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm import" }).click();
  await expect(
    page.getByText("Your money picture is ready.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Why this?" }).click();
  await expect(page.getByText("RULE: recurring.v1")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Accept quest" }).click();
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "I confirm this action.", exact: false })
    .check();
  await page
    .getByRole("button", { name: "Complete quest", exact: false })
    .click();
  await expect(
    page.getByText("Small win unlocked!", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("30 XP earned")).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Quest board", exact: false })
    .first()
    .click();
  await expect(page.getByText("30 XP earned")).toBeVisible();
});
test("mobile dashboard fits and navigation works", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Small wins. Real progress." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("button", { name: "Money coach", exact: false })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Let’s talk money." }),
  ).toBeVisible();
});
