import { test, expect } from "@playwright/test";

test.describe("Synapse.sh Additive Hostile Loop Smoke", () => {
  test("preserves Temple.OS default experience when daemon is offline and toggles Synapse mode cleanly", async ({
    page,
  }) => {
    await page.goto("/");

    // Wait for boot or skip immediately
    const skipBtn = page.getByRole("button", { name: /SKIP \(ESC\)/i });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
    }

    // HUD defaults gracefully to UNARMED
    const hudPill = page.getByRole("button", { name: /SYNAPSE · UNARMED/i });
    await expect(hudPill).toBeVisible();

    // Expand HUD and toggle 3D environment to Synapse
    await hudPill.click();
    await page.getByRole("button", { name: "Synapse" }).click();

    await expect(
      page.locator('canvas[aria-label*="point-cloud"]')
    ).toBeVisible();

    // Switch back to Temple Night
    await page.getByRole("button", { name: "Temple" }).click();
    await expect(
      page.locator('canvas[aria-label*="mountain temple"]')
    ).toBeVisible();
  });
});
