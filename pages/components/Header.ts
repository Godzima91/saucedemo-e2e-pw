import { type Locator, type Page, expect } from '@playwright/test';

/** Header shared by all logged-in pages: cart icon with badge, burger menu. */
export class Header {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  // Burger menu
  readonly menuButton: Locator;
  readonly closeMenuButton: Locator;
  /** Sliding side panel; carries aria-hidden="true" while closed. */
  readonly menuPanel: Locator;
  readonly menuItems: Locator;
  readonly allItemsLink: Locator;
  readonly dynamicCatalogLink: Locator;
  readonly dynamicCatalogSubmenu: Locator;
  readonly aboutLink: Locator;
  readonly logoutLink: Locator;
  readonly resetAppStateLink: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');

    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.closeMenuButton = page.getByRole('button', { name: 'Close Menu' });
    this.menuPanel = page.locator('.bm-menu-wrap');
    this.menuItems = this.menuPanel.locator('.bm-item-list > a');
    this.allItemsLink = page.getByTestId('inventory-sidebar-link');
    this.dynamicCatalogLink = page.getByTestId('dynamic-catalog-sidebar-link');
    this.dynamicCatalogSubmenu = page.getByTestId('dynamic-catalog-submenu');
    this.aboutLink = page.getByTestId('about-sidebar-link');
    this.logoutLink = page.getByTestId('logout-sidebar-link');
    this.resetAppStateLink = page.getByTestId('reset-sidebar-link');
  }

  async openCart() {
    await this.cartLink.click();
  }

  async expectCartCount(count: number) {
    if (count === 0) {
      await expect(this.cartBadge).toBeHidden();
    } else {
      await expect(this.cartBadge).toBeVisible();
      await expect(this.cartBadge).toHaveText(String(count));
    }
  }

  async openMenu() {
    await this.menuButton.click();
    await this.expectMenuOpen();
  }

  async closeMenu() {
    await this.closeMenuButton.click();
    await this.expectMenuClosed();
  }

  /**
   * aria-hidden flips to "false" as soon as the 0.5s slide-in starts; acting on the
   * menu before the animation ends is flaky (e.g. Escape is ignored in WebKit).
   * The panel is fully open when its computed transform is back to "none".
   *
   * Known site issue (Firefox/WebKit, under heavy parallel load, a few % of runs):
   * the menu can get stuck with aria-hidden="false" while the panel stays
   * display:none, so this assertion fails. CI retries absorb it.
   */
  async expectMenuOpen() {
    await expect(this.menuPanel).toHaveAttribute('aria-hidden', 'false');
    await expect
      .poll(() => this.menuPanel.evaluate((el) => getComputedStyle(el).transform), {
        message: 'menu slide-in animation should finish',
      })
      .toBe('none');
    await expect(this.allItemsLink).toBeVisible();
  }

  async expectMenuClosed() {
    await expect(this.menuPanel).toHaveAttribute('aria-hidden', 'true');
    await expect(this.allItemsLink).toBeHidden();
  }

  async logout() {
    await this.openMenu();
    await this.logoutLink.click();
  }

  async openDynamicCatalog(item: 'Lazy Load' | 'Spinner' | 'Slider') {
    await this.openMenu();
    await this.dynamicCatalogLink.click();
    await this.dynamicCatalogSubmenu.getByRole('button', { name: item, exact: true }).click();
  }
}
