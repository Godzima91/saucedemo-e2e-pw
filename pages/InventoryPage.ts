import { type Locator, type Page, expect } from '@playwright/test';
import { Header } from './components/Header';

export class InventoryPage {
  readonly page: Page;
  readonly header: Header;
  readonly title: Locator;
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.title = page.getByTestId('title');
    this.inventoryList = page.getByTestId('inventory-list');
    this.inventoryItems = page.getByTestId('inventory-item');
  }

  async goto() {
    await this.page.goto('/inventory.html');
  }

  /** @param timeout raise it for slow users such as performance_glitch_user */
  async expectLoaded({ timeout }: { timeout?: number } = {}) {
    await expect(this.page).toHaveURL(/\/inventory\.html$/, { timeout });
    await expect(this.title).toHaveText('Products', { timeout });
    await expect(this.inventoryList).toBeVisible({ timeout });
  }

  item(name: string): Locator {
    return this.inventoryItems.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }),
    });
  }

  async addToCart(name: string) {
    await this.item(name).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(name: string) {
    await this.item(name).getByRole('button', { name: 'Remove' }).click();
  }
}
