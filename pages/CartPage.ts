import { type Locator, type Page, expect } from '@playwright/test';
import { Header } from './components/Header';
import type { Product } from '../test-data/products';

export class CartPage {
  readonly page: Page;
  readonly header: Header;
  readonly title: Locator;
  readonly cartItems: Locator;
  readonly continueShoppingButton: Locator;
  readonly checkoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.title = page.getByTestId('title');
    this.cartItems = page.getByTestId('cart-list').getByTestId('inventory-item');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
    this.checkoutButton = page.getByTestId('checkout');
  }

  async goto() {
    await this.page.goto('/cart.html');
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/cart\.html$/);
    await expect(this.title).toHaveText('Your Cart');
  }

  item(name: string): Locator {
    return this.cartItems.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }),
    });
  }

  async removeItem(name: string) {
    await this.item(name).getByRole('button', { name: 'Remove' }).click();
  }

  /** Checks name, description, price and quantity of a product row. */
  async expectItem(product: Product, quantity = 1) {
    const row = this.item(product.name);
    await expect(row).toBeVisible();
    await expect(row.getByTestId('inventory-item-desc')).toHaveText(product.description);
    await expect(row.getByTestId('inventory-item-price')).toHaveText(`$${product.price.toFixed(2)}`);
    await expect(row.getByTestId('item-quantity')).toHaveText(String(quantity));
  }
}
