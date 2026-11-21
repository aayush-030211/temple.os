import { test, expect } from '@playwright/test';

test.describe('Desktop Shell E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('launches terminal from dock and executes command', async ({ page }) => {
    const terminalDockBtn = page.locator('.os-dock-item[data-app-id="terminal"]');
    await terminalDockBtn.click();

    const windowEl = page.locator('.os-window');
    await expect(windowEl).toBeVisible();

    const termInput = page.locator('.os-term-input');
    await termInput.fill('echo PlaywrightKernel');
    await termInput.press('Enter');

    await expect(page.locator('.os-term-output')).toContainText('PlaywrightKernel');
  });

  test('toggles maximize and restore via title bar double click', async ({ page }) => {
    await page.locator('.os-dock-item[data-app-id="editor"]').click();
    const titleBar = page.locator('.os-window-titlebar');

    await titleBar.dblclick();
    await expect(page.locator('.os-window')).toHaveClass(/os-maximized/);

    await titleBar.dblclick();
    await expect(page.locator('.os-window')).not.toHaveClass(/os-maximized/);
  });
});

