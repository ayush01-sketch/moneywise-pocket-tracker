import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("dashboard renders summary, charts and seeded transactions", async ({ page }, testInfo) => {
  await expect(page.getByRole("heading", { name: /Good morning/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Daily water drops" })).toBeVisible();
  await expect(page.locator(".bucket")).toBeVisible();
  await expect(page.locator(".water-drop")).toHaveCount(7);
  await expect(page.locator(".recharts-wrapper")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Savings goal" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent transactions" })).toBeVisible();
  await expect(page.locator(".transaction-row").first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("moneywise-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("heading", { name: /Good morning/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("moneywise-mobile.png"), fullPage: true });
});

test("add, search, edit and delete an expense", async ({ page }) => {
  await page.getByRole("button", { name: "Add transaction" }).click();
  await page.getByPlaceholder("e.g. 250").fill("175");
  await page.getByPlaceholder("What was this for?").fill("CI browser test");
  await page.getByRole("button", { name: "Save transaction" }).click();

  const search = page.getByPlaceholder("Search transactions...");
  await search.fill("CI browser test");
  const row = page.locator(".transaction-row").filter({ hasText: "CI browser test" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("₹175");

  await row.getByRole("button", { name: "Edit transaction" }).click();
  await page.getByPlaceholder("e.g. 250").fill("225");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(row).toContainText("₹225");

  page.once("dialog", dialog => dialog.accept());
  await row.getByRole("button", { name: "Delete transaction" }).click();
  await expect(page.getByText("No transactions found")).toBeVisible();
});

test("savings goal can be edited and persisted", async ({ page }) => {
  await page.getByRole("button", { name: "Edit savings goal" }).click();
  await page.getByPlaceholder("e.g. New headphones").fill("CI Savings Goal");
  await page.getByRole("button", { name: "Save goal" }).click();
  await expect(page.getByRole("heading", { name: "CI Savings Goal" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "CI Savings Goal" })).toBeVisible();
});
