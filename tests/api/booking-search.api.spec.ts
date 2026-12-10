import { test } from '@fixtures/test.fixture';
import { softAssert, assertPoll } from '@utils/assertions.util';
import { buildBooking, RUN_PREFIX } from '@factory/booking.factory';
import { searchCasesFor } from '@helpers/spec.helper';

// EPIC 100 - Booking platform
// FEATURE 120 - Find bookings
// STORY 115 - Search for bookings
test.describe(
  'Booking search API',
  {
    annotation: { type: 'Suite', description: 'API regression' },
    tag: ['@RegressionTest', '@APISearch'],
  },
  () => {
    // TEST every way of searching finds the booking we created and nothing else of ours
    test(
      'Search finds a booking by each filter',
      {
        annotation: [
          { type: 'EPIC', description: '100 - Booking platform' },
          { type: 'FEATURE', description: '120 - Find bookings' },
          { type: 'STORY', description: '115 - Search for bookings' },
        ],
        tag: ['@EP100', '@FT120', '@US115', '@S2'],
      },
      async ({ authedApi, testDataManager }) => {
        const payload = buildBooking();
        const { bookingid } = await authedApi.createBooking(payload);
        testDataManager.registerBooking(bookingid);

        // The cases are independent reads, so they run together instead of one after another.
        await test.step('AC1: each filter finds the booking (cases run in parallel)', async () => {
          await Promise.all(
            searchCasesFor(payload).map((scenario) =>
              assertPoll(`search by ${scenario.name} returns booking ${bookingid}`, async () =>
                (await authedApi.searchBookings(scenario.filter)).includes(bookingid),
              ),
            ),
          );
        });

        await test.step('AC2: a name filter returns only that guest', async () => {
          const found = await authedApi.searchBookings({ lastname: payload.lastname });
          softAssert(
            found,
            `searching ${payload.lastname} returns only booking ${bookingid}`,
          ).toEqual([bookingid]);
        });

        await test.step('AC3: a name nobody has returns an empty list', async () => {
          const found = await authedApi.searchBookings({
            lastname: `${RUN_PREFIX}NoSuchGuest${Date.now()}`,
          });
          softAssert(found, 'an unknown last name matches no booking').toEqual([]);
        });
      },
    );
  },
);
