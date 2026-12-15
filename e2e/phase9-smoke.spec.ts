import { test, expect } from "@playwright/test";

test("public landing, login and recovery routes render", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/INU ID|Injibara/i);
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Forgot password" })).toBeVisible();
});

test("protected student, scanner and public verification routes enforce access or render", async ({ page }) => {
  await page.goto("/app/student");
  await expect(page).toHaveURL(/\/(login|app\/student)/);
  await page.goto("/scan");
  await expect(page.getByRole("heading", { name: "Verify a student card" })).toBeVisible();
  await page.goto("/verify/tampered.invalid");
  await expect(page.getByText(/TAMPERED/i)).toBeVisible();
});
