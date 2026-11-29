import { test, expect } from '../fixtures';
import { LoginPage } from '../pages/LoginPage';
import { LOGIN_ERRORS, PASSWORD, USERS, VALID_USERS } from '../test-data/users';

// Login tests need a fresh, logged-out browser state
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login page', () => {
  test.describe('UI', () => {
    test('shows login form elements', async ({ loginPage, page }) => {
      await expect(page).toHaveTitle('Swag Labs');
      await expect(loginPage.usernameInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.loginButton).toBeVisible();
      await expect(loginPage.loginButton).toHaveValue('Login');
      await expect(loginPage.errorMessage).toBeHidden();
    });

    test('has placeholders on inputs', async ({ loginPage }) => {
      await expect(loginPage.usernameInput).toHaveAttribute('placeholder', 'Username');
      await expect(loginPage.passwordInput).toHaveAttribute('placeholder', 'Password');
    });

    test('masks the password input', async ({ loginPage }) => {
      await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
    });
  });

  test.describe('Successful login', () => {
    test('standard_user logs in and sees the inventory', async ({ loginPage, inventoryPage }) => {
      await loginPage.login(USERS.standard, PASSWORD);

      await inventoryPage.expectLoaded();
      await expect(inventoryPage.inventoryItems).toHaveCount(6);
    });

    test('logs in by pressing Enter in the password field', async ({ loginPage, inventoryPage }) => {
      await loginPage.fillCredentials(USERS.standard, PASSWORD);
      await loginPage.passwordInput.press('Enter');

      await inventoryPage.expectLoaded();
    });

    for (const username of VALID_USERS) {
      test(`${username} can log in`, async ({ loginPage, inventoryPage }) => {
        // performance_glitch_user deliberately renders the inventory with a delay
        const isSlowUser = username === USERS.performanceGlitch;
        if (isSlowUser) test.slow();

        await loginPage.login(username, PASSWORD);

        await inventoryPage.expectLoaded({ timeout: isSlowUser ? 30_000 : undefined });
      });
    }
  });

  test.describe('Failed login', () => {
    const cases = [
      { name: 'empty username and password', username: '', password: '', error: LOGIN_ERRORS.usernameRequired },
      { name: 'empty username', username: '', password: PASSWORD, error: LOGIN_ERRORS.usernameRequired },
      { name: 'empty password', username: USERS.standard, password: '', error: LOGIN_ERRORS.passwordRequired },
      { name: 'wrong password', username: USERS.standard, password: 'wrong_password', error: LOGIN_ERRORS.invalidCredentials },
      { name: 'unknown user', username: 'unknown_user', password: PASSWORD, error: LOGIN_ERRORS.invalidCredentials },
      { name: 'username in wrong case', username: 'Standard_User', password: PASSWORD, error: LOGIN_ERRORS.invalidCredentials },
      { name: 'password in wrong case', username: USERS.standard, password: 'Secret_Sauce', error: LOGIN_ERRORS.invalidCredentials },
      { name: 'locked out user', username: USERS.lockedOut, password: PASSWORD, error: LOGIN_ERRORS.lockedOut },
    ];

    for (const { name, username, password, error } of cases) {
      test(`shows an error for ${name}`, async ({ loginPage, page }) => {
        await loginPage.login(username, password);

        await loginPage.expectError(error);
        await loginPage.expectInputsHighlighted(true);
        await expect(page).toHaveURL('/');
      });
    }

    test('error can be dismissed with the close button', async ({ loginPage }) => {
      await loginPage.login(USERS.standard, 'wrong_password');
      await loginPage.expectError(LOGIN_ERRORS.invalidCredentials);

      await loginPage.errorCloseButton.click();

      await expect(loginPage.errorMessage).toBeHidden();
      // Actual site behaviour: the red highlight stays on the inputs after the
      // error is dismissed (cleared only on the next submit / page reload).
      await loginPage.expectInputsHighlighted(true);
    });

    test('keeps entered username after a failed attempt', async ({ loginPage }) => {
      await loginPage.login(USERS.standard, 'wrong_password');

      await expect(loginPage.usernameInput).toHaveValue(USERS.standard);
    });
  });

  test.describe('Protected routes', () => {
    const protectedPaths = ['/inventory.html', '/cart.html', '/checkout-step-one.html'];

    for (const path of protectedPaths) {
      test(`redirects to login when opening ${path} unauthenticated`, async ({ page }) => {
        const loginPage = new LoginPage(page);

        await page.goto(path);

        await expect(page).toHaveURL('/');
        await loginPage.expectError(LOGIN_ERRORS.protectedRoute(path));
      });
    }
  });
});
