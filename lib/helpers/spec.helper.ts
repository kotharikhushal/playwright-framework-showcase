import { BookingPayload } from '@factory/booking.factory';
import { BookingSearch } from '@helpers/booker-api.helper';

//#region Story 115 - Search for bookings
// Rules of the feature: every filter is optional, filters combine with AND, and a name filter
// matches the whole name. The search index trails writes by a short time, so callers must poll.

export type SearchCase = { name: string; filter: BookingSearch };

/** One case per way a guest can be found. All of them must find the same booking. */
export function searchCasesFor(booking: BookingPayload): SearchCase[] {
  return [
    { name: 'first name', filter: { firstname: booking.firstname } },
    { name: 'last name', filter: { lastname: booking.lastname } },
    {
      name: 'full name',
      filter: { firstname: booking.firstname, lastname: booking.lastname },
    },
    {
      name: 'name and dates',
      filter: {
        lastname: booking.lastname,
        checkin: booking.bookingdates.checkin,
        checkout: booking.bookingdates.checkout,
      },
    },
  ];
}
//#endregion
