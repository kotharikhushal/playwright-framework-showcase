import { BookerApi } from '@helpers/booker-api.helper';
import { logger } from '@helpers/logger';

type Cleanup = { description: string; run: () => Promise<unknown> };

/**
 * Registers every record a test creates and removes it afterwards, even when the test fails.
 * Tests run in parallel on shared systems, so each test owns its data and cleans up its own.
 */
export class TestDataManager {
  private readonly cleanups: Cleanup[] = [];

  constructor(private readonly api: BookerApi) {}

  registerBooking(id: number) {
    this.cleanups.push({
      description: `delete booking ${id}`,
      run: () => this.api.deleteBooking(id),
    });
  }

  async cleanup() {
    for (const item of this.cleanups.reverse()) {
      try {
        await item.run();
      } catch (error) {
        logger.warn(`Cleanup failed: ${item.description}`, error);
      }
    }
    this.cleanups.length = 0;
  }
}
