import { test as base } from '@playwright/test';
import { BookerApi } from '@helpers/booker-api.helper';
import { LoginPage } from '@pages/login.page';
import { InventoryPage } from '@pages/inventory.page';
import { TestDataManager } from './test-data-manager';

type Fixtures = {
  api: BookerApi;
  authedApi: BookerApi;
  testDataManager: TestDataManager;
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use, testInfo) => {
    await use(new BookerApi(request, testInfo));
  },

  authedApi: async ({ request }, use, testInfo) => {
    const api = new BookerApi(request, testInfo);
    await api.authenticate(
      process.env.BOOKER_USER ?? 'admin',
      process.env.BOOKER_PASSWORD ?? 'password123',
    );
    await use(api);
  },

  testDataManager: async ({ authedApi }, use) => {
    const manager = new TestDataManager(authedApi);
    await use(manager);
    await manager.cleanup();
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

export { expect } from '@playwright/test';
