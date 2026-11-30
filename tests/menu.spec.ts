import { test, expect } from '../fixtures';
import { LOGIN_ERRORS } from '../test-data/users';
import { PRODUCTS } from '../test-data/products';

// Logged in via storageState from auth.setup.ts; every test gets its own browser context,
// so logging out here does not affect other tests.

const MENU_ITEMS = ['All Items', 'Dynamic Catalog', 'About', 'Logout', 'Reset App State'];

test.describe('Burger menu', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
  });

  test.describe('Open and close', () => {
    test('is closed by default', async ({ inventoryPage }) => {
      await inventoryPage.header.expectMenuClosed();
      await expect(inventoryPage.header.menuButton).toBeVisible();
    });

    test('opens and shows all menu items in order', async ({ inventoryPage }) => {
      await inventoryPage.header.openMenu();

      await expect(inventoryPage.header.menuItems).toHaveText(MENU_ITEMS);
    });

    test('closes with the X button', async ({ inventoryPage }) => {
      await inventoryPage.header.openMenu();

      await inventoryPage.header.closeMenu();
    });

    test('closes with the Escape key', async ({ inventoryPage, page }) => {
      await inventoryPage.header.openMenu();

      await page.keyboard.press('Escape');

      await inventoryPage.header.expectMenuClosed();
    });

    for (const path of ['/inventory.html', '/cart.html', '/checkout-step-one.html']) {
      test(`is available on ${path}`, async ({ inventoryPage, page }) => {
        await page.goto(path);

        await inventoryPage.header.openMenu();
        await expect(inventoryPage.header.menuItems).toHaveText(MENU_ITEMS);
      });
    }
  });

  test.describe('All Items', () => {
    test('returns to the products page from the cart and closes the menu', async ({
      inventoryPage,
      cartPage,
    }) => {
      await cartPage.goto();
      await cartPage.expectLoaded();

      await cartPage.header.openMenu();
      await cartPage.header.allItemsLink.click();

      await inventoryPage.expectLoaded();
      await inventoryPage.header.expectMenuClosed();
    });
  });

  test.describe('Dynamic Catalog', () => {
    test('expands a submenu with three catalog variants', async ({ inventoryPage }) => {
      const { header } = inventoryPage;
      await header.openMenu();
      await expect(header.dynamicCatalogSubmenu).toBeHidden();
      await expect(header.dynamicCatalogLink).toHaveAttribute('aria-expanded', 'false');

      await header.dynamicCatalogLink.click();

      await expect(header.dynamicCatalogLink).toHaveAttribute('aria-expanded', 'true');
      await expect(header.dynamicCatalogSubmenu.getByRole('button')).toHaveText([
        'Lazy Load',
        'Spinner',
        'Slider',
      ]);
    });

    const variants = [
      { item: 'Lazy Load', path: '/dynamic-catalog-lazy-load.html' },
      { item: 'Spinner', path: '/dynamic-catalog-spinner.html' },
      { item: 'Slider', path: '/dynamic-catalog-slider.html' },
    ] as const;

    for (const { item, path } of variants) {
      test(`${item} opens its catalog page`, async ({ inventoryPage, page }) => {
        await inventoryPage.header.openDynamicCatalog(item);

        await expect(page).toHaveURL(path);
        await expect(page.getByTestId('title')).toHaveText(`Dynamic Catalog - ${item}`);
      });
    }
  });

  test.describe('About', () => {
    test('links to the Sauce Labs website', async ({ inventoryPage, page }) => {
      await inventoryPage.header.openMenu();
      await expect(inventoryPage.header.aboutLink).toHaveAttribute('href', 'https://saucelabs.com/');

      await inventoryPage.header.aboutLink.click();

      // Only check that navigation starts: the external site itself is out of scope.
      await page.waitForURL(/^https:\/\/saucelabs\.com\//, { waitUntil: 'commit' });
    });
  });

  test.describe('Logout', () => {
    test('logs out to the login page and clears the session', async ({ inventoryPage, page }) => {
      await inventoryPage.header.logout();

      await expect(page).toHaveURL('/');
      await expect(page.getByTestId('login-button')).toBeVisible();
      const cookies = await page.context().cookies();
      expect(cookies.find((c) => c.name === 'session-username')).toBeUndefined();
    });

    test('protected pages are not reachable after logout', async ({ inventoryPage, page }) => {
      await inventoryPage.header.logout();
      await expect(page).toHaveURL('/');

      await page.goto('/inventory.html');

      await expect(page).toHaveURL('/');
      await expect(page.getByTestId('error')).toHaveText(
        LOGIN_ERRORS.protectedRoute('/inventory.html'),
      );
    });

    test('browser Back after logout does not show the products page', async ({
      inventoryPage,
      page,
    }) => {
      // Known site bug: when the browser restores /inventory.html from the back/forward
      // cache, the site does not re-check the session, so products are shown without
      // being logged in. Whether bfcache kicks in depends on browser and OS (seen in
      // WebKit locally and in Chromium on the Linux CI runner), so the test is not
      // deterministic. "Back then reload" below covers that the session is really gone.
      test.fixme(true, 'Site does not re-check the session on back/forward cache restore');

      await inventoryPage.header.logout();
      await expect(page).toHaveURL('/');

      await page.goBack();

      await expect(page).toHaveURL('/');
      await expect(page.getByTestId('error')).toHaveText(
        LOGIN_ERRORS.protectedRoute('/inventory.html'),
      );
    });

    test('Back then reload after logout lands on the login page', async ({ inventoryPage, page }) => {
      await inventoryPage.header.logout();
      await expect(page).toHaveURL('/');

      await page.goBack();
      await page.reload();

      await expect(page).toHaveURL('/');
      await expect(page.getByTestId('login-button')).toBeVisible();
    });
  });

  test.describe('Reset App State', () => {
    test.beforeEach(async ({ inventoryPage }) => {
      await inventoryPage.addToCart(PRODUCTS.backpack.name);
      await inventoryPage.addToCart(PRODUCTS.bikeLight.name);
      await inventoryPage.header.expectCartCount(2);
    });

    test('empties the cart and removes the counter', async ({ inventoryPage, cartPage }) => {
      await inventoryPage.header.openMenu();
      await inventoryPage.header.resetAppStateLink.click();

      await inventoryPage.header.expectCartCount(0);
      await cartPage.goto();
      await expect(cartPage.cartItems).toHaveCount(0);
    });

    test('resets "Remove" buttons back to "Add to cart"', async ({ inventoryPage }) => {
      test.fail(
        true,
        'Known site bug: after Reset App State the product buttons keep showing "Remove" until the page is reloaded',
      );

      await inventoryPage.header.openMenu();
      await inventoryPage.header.resetAppStateLink.click();
      await inventoryPage.header.expectCartCount(0);

      await expect(inventoryPage.page.getByRole('button', { name: 'Remove' })).toHaveCount(0, {
        timeout: 2_000,
      });
    });
  });
});
