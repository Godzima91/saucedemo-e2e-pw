import { type Locator, type Page, expect } from '@playwright/test';

/** Minimal inventory page object: only what login tests need for now. */
export class InventoryPage {
  readonly page: Page;
  readonly title: Locator;
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.getByTestId('title');
    this.inventoryList = page.getByTestId('inventory-list');
    this.inventoryItems = page.getByTestId('inventory-item');
  }

  /** @param timeout raise it for slow users such as performance_glitch_user */
  async expectLoaded({ timeout }: { timeout?: number } = {}) {
    await expect(this.page).toHaveURL(/\/inventory\.html$/, { timeout });
    await expect(this.title).toHaveText('Products', { timeout });
    await expect(this.inventoryList).toBeVisible({ timeout });
  }
}
