import { APIRequestContext, APIResponse, TestInfo } from '@playwright/test';
import { BookingPayload } from '@factory/booking.factory';
import { logger } from './logger';

export interface CreatedBooking {
  bookingid: number;
  booking: BookingPayload;
}

export type BookingSearch = {
  firstname?: string;
  lastname?: string;
  checkin?: string;
  checkout?: string;
};

/**
 * One place for every API call. Each request and response is attached to the test,
 * so a failed report shows exactly what was sent and received.
 */
export class BookerApi {
  private token?: string;

  constructor(
    private readonly request: APIRequestContext,
    private readonly testInfo: TestInfo,
  ) {}

  private async attach(name: string, body: unknown) {
    await this.testInfo.attach(name, {
      body: JSON.stringify(body, null, 2),
      contentType: 'application/json',
    });
  }

  private async record(label: string, requestBody: unknown, response: APIResponse) {
    const text = await response.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      /* some responses are plain text */
    }
    await this.attach(`${label} request`, requestBody ?? {});
    await this.attach(`${label} response (${response.status()})`, parsed);
    logger.debug(`${label} -> ${response.status()}`);
    return parsed;
  }

  async ping(): Promise<number> {
    const response = await this.request.get('/ping');
    return response.status();
  }

  async authenticate(username: string, password: string): Promise<string> {
    const data = { username, password };
    const response = await this.request.post('/auth', { data });
    const body = (await this.record('auth', { username, password: '***' }, response)) as {
      token?: string;
    };
    if (!body.token) throw new Error(`Authentication failed for ${username}`);
    this.token = body.token;
    return body.token;
  }

  async createBooking(payload: BookingPayload): Promise<CreatedBooking> {
    const response = await this.request.post('/booking', { data: payload });
    const body = (await this.record('create booking', payload, response)) as CreatedBooking;
    if (!response.ok()) throw new Error(`Create booking failed with ${response.status()}`);
    return body;
  }

  async getBooking(id: number): Promise<{ status: number; body: BookingPayload | string }> {
    const response = await this.request.get(`/booking/${id}`);
    const body = (await this.record(`get booking ${id}`, undefined, response)) as
      BookingPayload | string;
    return { status: response.status(), body };
  }

  async updateBooking(id: number, payload: BookingPayload): Promise<number> {
    const response = await this.request.put(`/booking/${id}`, {
      data: payload,
      headers: { Cookie: `token=${this.requireToken()}` },
    });
    await this.record(`update booking ${id}`, payload, response);
    return response.status();
  }

  async partialUpdateBooking(id: number, changes: Partial<BookingPayload>): Promise<number> {
    const response = await this.request.patch(`/booking/${id}`, {
      data: changes,
      headers: { Cookie: `token=${this.requireToken()}` },
    });
    await this.record(`patch booking ${id}`, changes, response);
    return response.status();
  }

  /** Returns the ids of bookings that match the filter. Only the filters you pass are applied. */
  async searchBookings(filter: BookingSearch): Promise<number[]> {
    const response = await this.request.get('/booking', { params: filter });
    const body = (await this.record('search bookings', filter, response)) as {
      bookingid: number;
    }[];
    return body.map((b) => b.bookingid);
  }

  async deleteBooking(id: number): Promise<number> {
    const response = await this.request.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${this.requireToken()}` },
    });
    await this.record(`delete booking ${id}`, undefined, response);
    return response.status();
  }

  private requireToken(): string {
    if (!this.token) throw new Error('Call authenticate() first');
    return this.token;
  }
}
