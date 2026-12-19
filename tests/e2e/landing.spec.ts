import { expect, test } from "@playwright/test";

{}test("landing page renders hero, services and required sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Write, research, and export professional documents.",
  );
  await expect(page.getByRole("link", { name: /Start Writing/ }).first()).toBeVisible();
  await expect(page.getByText("All-in-One AI Writing Workspace")).toBeVisible();

  await expect(page.locator("#services")).toBeVisible();
  await expect(page.locator("#how-it-works")).toBeVisible();
  await expect(page.locator("#formats")).toBeVisible();
  await expect(page.locator("#faq")).toBeVisible();

  // Forbidden buttons must not appear on the landing page.
  await expect(page.getByRole("button", { name: /^Open file$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^New document$/i })).toHaveCount(0);
  await expect(page.getByText(/My Editor/)).toHaveCount(0);

  // Final CTA
  await expect(page.getByRole("heading", { name: "Start writing" })).toBeVisible();
});

test("navbar links scroll to sections and navigate to pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Features" }).first().click();
  await expect(page.locator("#services")).toBeInViewport();
  await page.getByRole("link", { name: "FAQ" }).first().click();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(page.getByRole("heading", { name: "Frequently Asked Questions" })).toBeVisible();
});

test("/app is not accessible when logged out (redirects to login)", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: /Sign in/ })).toBeVisible();
});

test("login page offers email/password and magic link", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel(/Email/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Magic link/ })).toBeVisible();
});

test("navbar shows Features, Pricing, Contact, FAQ and Get Started", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Features" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Contact" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "FAQ" })).toBeVisible();
  await expect(nav.getByRole("link", { name: /Get Started/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "/faq");
});

test("mobile menu opens, lists all links, and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menuBtn = page.getByRole("button", { name: "Open menu" });
  await expect(menuBtn).toBeVisible();
  await menuBtn.click();
  const panel = page.locator("#mobile-nav");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("link", { name: "Features" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "FAQ" })).toBeVisible();
  await expect(panel.getByRole("link", { name: /Get Started/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("FAQ accordion on the main page expands and collapses", async ({ page }) => {
  await page.goto("/");
  const faq = page.locator("#faq");
  await faq.scrollIntoViewIfNeeded();
  await expect(faq).toBeVisible();
  await expect(faq.getByText("Frequently Asked Questions")).toBeVisible();

  const firstQ = faq.getByRole("button", { name: /What is AI Writer\?/ });
  await expect(firstQ).toHaveAttribute("aria-expanded", "true"); // first item open by default
  await firstQ.click();
  await expect(firstQ).toHaveAttribute("aria-expanded", "false");

  const secondQ = faq.getByRole("button", { name: /Which file formats/ });
  await secondQ.click();
  await expect(secondQ).toHaveAttribute("aria-expanded", "true");
  await expect(faq.getByText(/PDF, DOCX, TXT, and RTF/)).toBeVisible();
});

test("SEO: sitemap and robots are served", async ({ page }) => {
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain("sitemap");
  const robots = await page.request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("Disallow");
});
