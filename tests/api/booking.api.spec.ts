import { test } from '@fixtures/test.fixture';
import { softAssert, assert } from '@utils/assertions.util';
import { buildBooking } from '@factory/booking.factory';

// EPIC 100 - Booking platform
// FEATURE 110 - Booking management
// STORY 111 - A guest booking can be created, read, changed and removed
test.describe(
  'Booking API',
  {
    annotation: { type: 'Octane_Suite', description: 'API regression' },
    tag: ['@RegressionTest', '@APIBooking'],
  },
  () => {
    // TEST create, read back and update one booking: one setup, one step per acceptance criterion
    test(
      'Booking lifecycle',
      {
        annotation: [
          { type: 'EPIC', description: '100 - Booking platform' },
          { type: 'FEATURE', description: '110 - Booking management' },
          { type: 'STORY', description: '111 - Manage a booking' },
        ],
        tag: ['@EP100', '@FT110', '@US111', '@S1', '@Smoke'],
      },
      async ({ authedApi, testDataManager }) => {
        const payload = buildBooking();

        const created = await test.step('AC1: a booking can be created', async () => {
          const result = await authedApi.createBooking(payload);
          testDataManager.registerBooking(result.bookingid);
          softAssert(result.bookingid, 'creating a booking returns an id').toBeGreaterThan(0);
          return result;
        });

        await test.step('AC2: the created booking can be read back unchanged', async () => {
          const read = await authedApi.getBooking(created.bookingid);
          assert(read.status, `GET booking ${created.bookingid} returns 200`).toBe(200);
          softAssert(read.body, `booking ${created.bookingid} matches what was sent`).toMatchObject(
            payload,
          );
        });

        await test.step('AC3: the booking can be updated', async () => {
          const changed = buildBooking({ firstname: `${payload.firstname}X`, totalprice: 999 });
          const status = await authedApi.updateBooking(created.bookingid, changed);
          softAssert(status, `PUT booking ${created.bookingid} returns 200`).toBe(200);
          const read = await authedApi.getBooking(created.bookingid);
          softAssert(read.body, `booking ${created.bookingid} shows the update`).toMatchObject({
            totalprice: 999,
          });
        });
      },
    );

    // TEST a removed booking is really gone
    test(
      'Deleted booking cannot be read',
      {
        annotation: [
          { type: 'EPIC', description: '100 - Booking platform' },
          { type: 'FEATURE', description: '110 - Booking management' },
          { type: 'STORY', description: '112 - Remove a booking' },
        ],
        tag: ['@EP100', '@FT110', '@US112', '@S1'],
      },
      async ({ authedApi, testDataManager }) => {
        const { bookingid } = await authedApi.createBooking(buildBooking());
        testDataManager.registerBooking(bookingid);

        const deleteStatus = await authedApi.deleteBooking(bookingid);
        softAssert(deleteStatus, `DELETE booking ${bookingid} is accepted`).toBe(201);

        const read = await authedApi.getBooking(bookingid);
        softAssert(read.status, `booking ${bookingid} is gone after delete`).toBe(404);
      },
    );

    // TEST several guests with different needs, driven from one list of cases
    const cases = [
      { name: 'paid deposit', overrides: { depositpaid: true } },
      { name: 'no deposit', overrides: { depositpaid: false } },
      { name: 'long stay price', overrides: { totalprice: 5000 } },
    ];

    for (const scenario of cases) {
      test(
        `Create booking: ${scenario.name}`,
        {
          annotation: [
            { type: 'EPIC', description: '100 - Booking platform' },
            { type: 'FEATURE', description: '110 - Booking management' },
            { type: 'STORY', description: '113 - Booking variations' },
          ],
          tag: ['@EP100', '@FT110', '@US113', '@S1'],
        },
        async ({ authedApi, testDataManager }) => {
          const payload = buildBooking(scenario.overrides);
          const { bookingid, booking } = await authedApi.createBooking(payload);
          testDataManager.registerBooking(bookingid);
          softAssert(booking, `booking ${bookingid} keeps the requested values`).toMatchObject(
            scenario.overrides,
          );
        },
      );
    }

    // TEST a booking cannot be removed without signing in
    test(
      'Unauthenticated delete is refused',
      {
        annotation: [
          { type: 'EPIC', description: '100 - Booking platform' },
          { type: 'FEATURE', description: '110 - Booking management' },
          { type: 'STORY', description: '114 - Access control' },
        ],
        tag: ['@EP100', '@FT110', '@US114', '@S1'],
      },
      async ({ request, authedApi, testDataManager }) => {
        const { bookingid } = await authedApi.createBooking(buildBooking());
        testDataManager.registerBooking(bookingid);

        // A bare request context carries no token, so the service must refuse.
        const response = await request.delete(`/booking/${bookingid}`);
        softAssert(
          response.status(),
          `DELETE booking ${bookingid} without a token is refused`,
        ).toBe(403);

        const read = await authedApi.getBooking(bookingid);
        softAssert(read.status, `booking ${bookingid} still exists after the refused delete`).toBe(
          200,
        );
      },
    );
  },
);
