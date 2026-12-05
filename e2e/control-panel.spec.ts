import { expect, test } from "@playwright/test";

test("loads the first mile demo control panel", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /First Mile/ })).toBeVisible();
  await expect(page.getByText("LOCAL DEMO RECORDS")).toBeVisible();
});
