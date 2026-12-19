import { expect, test } from "@playwright/test";

/**
 * Guards the black & white theme: every rendered color (text, backgrounds,
 * borders, gradients, shadows, icons) must be neutral (r≈g≈b).
 * Covers the pages reachable without login; workspace pages share the same
 * primitives/tokens and were audited page-by-page during the conversion.
 */
async function nonNeutralColors(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    const extract = (v: string): [number, number, number][] => {
      const out: [number, number, number][] = [];
      const re = /rgba?\(([^)]+)\)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(v)) !== null) {
        const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        const [r, g, b, a = 1] = parts;
        if (a !== 0 && [r, g, b].every((n) => Number.isFinite(n))) out.push([r, g, b]);
      }
      return out;
    };
    const bad = new Set<string>();
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      const values = [
        cs.color, cs.backgroundColor, cs.borderTopColor, cs.outlineColor,
        cs.fill, cs.stroke, cs.backgroundImage, cs.boxShadow, cs.textDecorationColor,
      ];
      for (const v of values) {
        for (const [r, g, b] of extract(v)) {
          if (Math.max(r, g, b) - Math.min(r, g, b) > 10) {
            bad.add(`${el.tagName.toLowerCase()}: ${v.slice(0, 80)}`);
          }
        }
      }
    }
    return [...bad];
  });
}

test("landing page renders in pure black & white (light)", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  expect(await nonNeutralColors(page)).toEqual([]);
});

test("single premium theme: dark OS still renders the light black & white theme", async ({ page }) => {
  await page.goto("/");
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(darkBg).toBe(lightBg);
  expect(await nonNeutralColors(page)).toEqual([]);
});

test("login page renders in pure black & white", async ({ page }) => {
  await page.goto("/login");
  expect(await nonNeutralColors(page)).toEqual([]);
});
