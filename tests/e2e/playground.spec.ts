import { test, expect } from "@playwright/test";

test("public playground persists game progress without authentication or live AI", async ({
  page,
  context,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/"))
      requests.push(new URL(request.url()).pathname);
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Explore with sample data" }).click();
  await expect(
    page.getByText("20 rows found.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm import" }).click();
  await page.getByRole("button", { name: "Accept quest", exact: true }).click();
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "I confirm this action.", exact: false })
    .check();
  await page
    .getByRole("button", { name: "Complete quest", exact: false })
    .click();
  await expect(page.getByText("30 XP earned")).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Quest board", exact: false })
    .first()
    .click();
  await expect(page.getByText("30 XP earned")).toBeVisible();
  await page
    .getByRole("button", { name: "Money coach", exact: false })
    .first()
    .click();
  await page.getByRole("checkbox").check();
  await page
    .getByRole("textbox", { name: "Message to Boss" })
    .fill("What should I try?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("Built-in guidance", { exact: true }),
  ).toBeVisible();
  expect(requests.every((path) => path === "/api/demo-sample")).toBe(true);
  const second = await context.newPage();
  await second.goto("/demo");
  await expect(
    second.getByRole("button", { name: "Explore with sample data" }),
  ).toBeVisible();
  await second.close();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete workspace data" }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Explore with sample data" }),
  ).toBeVisible();
});
