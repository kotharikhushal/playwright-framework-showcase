import { test, expect } from '@fixtures/test.fixture';
import { softAssert } from '@utils/assertions.util';

// EPIC 200 - Online shop
// FEATURE 210 - Sign in and basket
test.describe(
  'Shop UI',
  {
    annotation: { type: 'Octane_Suite', description: 'UI regression' },
    tag: ['@RegressionTest', '@UIShop'],
  },
  () => {
    // TEST a valid user signs in, sees the catalogue and fills the basket
    test(
      'Sign in and add to basket',
      {
        annotation: [
          { type: 'EPIC', description: '200 - Online shop' },
          { type: 'FEATURE', description: '210 - Sign in and basket' },
          { type: 'STORY', description: '211 - Buy something' },
        ],
        tag: ['@EP200', '@FT210', '@US211', '@S1', '@Smoke'],
      },
      async ({ loginPage, inventoryPage }) => {
        await test.step('AC1: valid credentials open the catalogue', async () => {
          await loginPage.open();
          await loginPage.login(
            process.env.SAUCE_USER ?? 'standard_user',
            process.env.SAUCE_PASSWORD ?? 'secret_sauce',
          );
          await expect(inventoryPage.title).toHaveText('Products');
          softAssert(await inventoryPage.items.count(), 'catalogue lists products').toBeGreaterThan(
            0,
          );
        });

        await test.step('AC2: adding a product updates the basket badge', async () => {
          await inventoryPage.addToCart('Sauce Labs Backpack');
          await expect(inventoryPage.cartBadge).toHaveText('1');
        });
      },
    );

    // TEST invalid credentials are refused with a clear message
    test(
      'Wrong password is refused',
      {
        annotation: [
          { type: 'EPIC', description: '200 - Online shop' },
          { type: 'FEATURE', description: '210 - Sign in and basket' },
          { type: 'STORY', description: '212 - Access control' },
        ],
        tag: ['@EP200', '@FT210', '@US212', '@S1'],
      },
      async ({ loginPage }) => {
        await loginPage.open();
        await loginPage.login('standard_user', 'wrong-password');
        await expect(loginPage.error).toContainText('do not match');
      },
    );
  },
);
