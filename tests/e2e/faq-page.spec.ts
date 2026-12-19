import { expect, test } from "@playwright/test";

test("/faq editorial question list expands, collapses and filters", async ({ page }) => {
  await page.goto("/faq");
  await expect(page.getByRole("heading", { name: "Frequently Asked Questions" })).toBeVisible();

  const firstQ = page.getByRole("button", { name: /What is AI Writer\?/ });
  await expect(firstQ).toHaveAttribute("aria-expanded", "true"); // first item open by default

  const secondQ = page.getByRole("button", { name: /Which file formats/ });
  await secondQ.click();
  await expect(secondQ).toHaveAttribute("aria-expanded", "true");
  await expect(firstQ).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#faq-a-2")).toBeVisible();
  await expect(page.locator("#faq-a-2")).toContainText(/PDF, DOCX, TXT, and RTF/);

  await secondQ.click();
  await expect(secondQ).toHaveAttribute("aria-expanded", "false");

  // Category filter still works with the new list UI.
  await page.getByRole("button", { name: "Security", exact: true }).click();
  await expect(page.getByRole("button", { name: /How is my document data handled/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /What is AI Writer\?/ })).toHaveCount(0);
});
