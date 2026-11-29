import { test, expect } from '../fixtures';
import { PRODUCTS } from '../test-data/products';

// Logged in via storageState from auth.setup.ts; every test gets a fresh, empty cart.
const product = PRODUCTS.backpack;

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
    await inventoryPage.header.expectCartCount(0);
  });

  test('adding a product shows the red counter on the cart icon', async ({ inventoryPage }) => {
    await inventoryPage.addToCart(product.name);

    await inventoryPage.header.expectCartCount(1);
    await expect(inventoryPage.header.cartBadge).toHaveCSS('background-color', 'rgb(226, 35, 26)');
    // The button flips to "Remove" for the added product
    await expect(
      inventoryPage.item(product.name).getByRole('button', { name: 'Remove' }),
    ).toBeVisible();
  });

  test('cart shows the added product with the correct price', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(product.name);
    await inventoryPage.header.openCart();

    await cartPage.expectLoaded();
    await expect(cartPage.cartItems).toHaveCount(1);
    await cartPage.expectItem(product);
  });

  test('removing the product leaves the cart empty', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(product.name);
    await inventoryPage.header.openCart();
    await cartPage.expectItem(product);

    await cartPage.removeItem(product.name);

    await expect(cartPage.cartItems).toHaveCount(0);
    await cartPage.header.expectCartCount(0);
  });

  test('Continue Shopping returns to the products page and keeps the user logged in', async ({
    inventoryPage,
    cartPage,
    page,
  }) => {
    await inventoryPage.addToCart(product.name);
    await inventoryPage.header.openCart();
    await cartPage.expectLoaded();

    await cartPage.continueShoppingButton.click();

    await inventoryPage.expectLoaded();
    // Still logged in: session cookie is present and the cart content is preserved
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === 'session-username')?.value).toBe('standard_user');
    await inventoryPage.header.expectCartCount(1);
    // Reloading keeps the user on the products page instead of the login page
    await page.reload();
    await inventoryPage.expectLoaded();
  });
});
