import { readFile } from 'node:fs/promises';
import { test, expect } from '../fixtures';
import { PRODUCTS } from '../test-data/products';
import { CHECKOUT_ERRORS, CHECKOUT_INFO, CUSTOMER, TAX_RATE, money } from '../test-data/checkout';

// Logged in via storageState from auth.setup.ts; every test gets a fresh, empty cart.
const product = PRODUCTS.backpack;

test.describe('Checkout', () => {
  test.beforeEach(async ({ inventoryPage, cartPage, checkoutInfoPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(product.name);
    await inventoryPage.header.openCart();
    await cartPage.expectItem(product);
    await cartPage.checkoutButton.click();
    await checkoutInfoPage.expectLoaded();
  });

  test('Continue with empty fields highlights all inputs in red', async ({ checkoutInfoPage }) => {
    await checkoutInfoPage.continue();

    await checkoutInfoPage.expectError(CHECKOUT_ERRORS.firstNameRequired);
    for (const input of checkoutInfoPage.inputs) {
      await expect(input).toHaveClass(/input_error/);
    }
    await checkoutInfoPage.expectLoaded();
  });

  test('required fields are validated one by one', async ({ checkoutInfoPage }) => {
    await checkoutInfoPage.continue();
    await checkoutInfoPage.expectError(CHECKOUT_ERRORS.firstNameRequired);

    await checkoutInfoPage.firstNameInput.fill(CUSTOMER.firstName);
    await checkoutInfoPage.continue();
    await checkoutInfoPage.expectError(CHECKOUT_ERRORS.lastNameRequired);

    await checkoutInfoPage.lastNameInput.fill(CUSTOMER.lastName);
    await checkoutInfoPage.continue();
    await checkoutInfoPage.expectError(CHECKOUT_ERRORS.postalCodeRequired);
  });

  test('overview shows correct order data and Finish completes the order', async ({
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await checkoutInfoPage.fill(CUSTOMER);
    await checkoutInfoPage.continue();

    // Overview: product data
    await checkoutOverviewPage.expectLoaded();
    await expect(checkoutOverviewPage.items).toHaveCount(1);
    const row = checkoutOverviewPage.item(product.name);
    await expect(row.getByTestId('item-quantity')).toHaveText('1');
    await expect(row.getByTestId('inventory-item-desc')).toHaveText(product.description);
    await expect(row.getByTestId('inventory-item-price')).toHaveText(money(product.price));

    // Overview: payment, shipping and totals
    const tax = Math.round(product.price * TAX_RATE * 100) / 100;
    await expect(checkoutOverviewPage.paymentInfo).toHaveText(CHECKOUT_INFO.payment);
    await expect(checkoutOverviewPage.shippingInfo).toHaveText(CHECKOUT_INFO.shipping);
    await expect(checkoutOverviewPage.subtotal).toHaveText(`Item total: ${money(product.price)}`);
    await expect(checkoutOverviewPage.tax).toHaveText(`Tax: ${money(tax)}`);
    await expect(checkoutOverviewPage.total).toHaveText(`Total: ${money(product.price + tax)}`);

    await checkoutOverviewPage.finish();

    // Complete page
    await checkoutCompletePage.expectLoaded();
    await expect(checkoutCompletePage.completeHeader).toHaveText(CHECKOUT_INFO.completeHeader);
    await expect(checkoutCompletePage.completeText).toHaveText(CHECKOUT_INFO.completeText);
    await expect(checkoutCompletePage.backHomeButton).toBeVisible();
    await expect(checkoutCompletePage.backHomeButton).toHaveText('Back Home');
    await expect(checkoutCompletePage.generatePdfButton).toBeVisible();
    await expect(checkoutCompletePage.generatePdfButton).toHaveText('Generate PDF order');
    await checkoutCompletePage.header.expectCartCount(0);
  });

  test('Generate PDF order downloads a PDF, then Back Home returns to products', async ({
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
    inventoryPage,
  }) => {
    await checkoutInfoPage.fill(CUSTOMER);
    await checkoutInfoPage.continue();
    await checkoutOverviewPage.finish();
    await checkoutCompletePage.expectLoaded();

    const downloadPromise = checkoutCompletePage.page.waitForEvent('download');
    await checkoutCompletePage.generatePdfButton.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^swag-labs-order-.*\.pdf$/);
    const content = await readFile(await download.path());
    expect(content.subarray(0, 5).toString()).toBe('%PDF-');
    expect(content.length).toBeGreaterThan(1000);

    await checkoutCompletePage.backHomeButton.click();

    await inventoryPage.expectLoaded();
    await inventoryPage.header.expectCartCount(0);
  });
});
