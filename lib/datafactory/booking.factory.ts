import { faker } from '@faker-js/faker';

/** Every record created by a run carries this prefix, so parallel runs never collide. */
export const RUN_PREFIX = 'PW';

export type BookingDates = {
  checkin: string;
  checkout: string;
};

export type BookingPayload = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Builds a valid booking. Pass overrides to drive variations from a list of cases. */
export function buildBooking(overrides: Partial<BookingPayload> = {}): BookingPayload {
  const checkin = faker.date.soon({ days: 30 });
  const checkout = new Date(checkin.getTime() + faker.number.int({ min: 1, max: 14 }) * 86_400_000);
  return {
    firstname: `${RUN_PREFIX}${faker.person.firstName()}`,
    lastname: `${RUN_PREFIX}${faker.person.lastName()}`,
    totalprice: faker.number.int({ min: 50, max: 900 }),
    depositpaid: faker.datatype.boolean(),
    bookingdates: { checkin: iso(checkin), checkout: iso(checkout) },
    additionalneeds: faker.helpers.arrayElement(['Breakfast', 'Late checkout', 'Parking']),
    ...overrides,
  };
}
