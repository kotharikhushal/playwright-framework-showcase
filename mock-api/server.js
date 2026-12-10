// Tiny local stand-in for the public restful-booker API, so the API tests can run offline
// and in CI without depending on a shared public service. Same routes and status codes.
const http = require('http');

const PORT = process.env.MOCK_PORT || 3001;
const TOKEN = 'mock-token-abc123';
const bookings = new Map();
// The search index trails writes by a short lag, like many real systems, so tests must poll.
const INDEX_LAG_MS = Number(process.env.MOCK_INDEX_LAG_MS ?? 300);
const indexedAt = new Map();
let nextId = 1;

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

const authorised = (req) => (req.headers.cookie || '').includes(`token=${TOKEN}`);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const match = url.pathname.match(/^\/booking\/(\d+)$/);

  if (req.method === 'GET' && url.pathname === '/ping')
    return send(res, 201, 'Created', 'text/plain');

  if (req.method === 'POST' && url.pathname === '/auth') {
    const body = await readBody(req);
    if (body && body.username === 'admin' && body.password === 'password123') {
      return send(res, 200, { token: TOKEN });
    }
    return send(res, 200, { reason: 'Bad credentials' });
  }

  if (req.method === 'POST' && url.pathname === '/booking') {
    const body = await readBody(req);
    if (!body || !body.firstname || !body.lastname || !body.bookingdates) {
      return send(res, 500, 'Internal Server Error', 'text/plain');
    }
    const bookingid = nextId++;
    // Known defect, kept on purpose so the showcase can demonstrate the BUG pattern:
    // a negative price should be rejected with 400 but is accepted.
    bookings.set(bookingid, body);
    indexedAt.set(bookingid, Date.now() + INDEX_LAG_MS);
    return send(res, 200, { bookingid, booking: body });
  }

  if (req.method === 'GET' && url.pathname === '/booking') {
    const q = url.searchParams;
    const ids = [...bookings.entries()]
      .filter(([id, b]) => Date.now() >= (indexedAt.get(id) ?? 0))
      .filter(([, b]) => !q.get('firstname') || b.firstname === q.get('firstname'))
      .filter(([, b]) => !q.get('lastname') || b.lastname === q.get('lastname'))
      .filter(([, b]) => !q.get('checkin') || b.bookingdates.checkin >= q.get('checkin'))
      .filter(([, b]) => !q.get('checkout') || b.bookingdates.checkout <= q.get('checkout'))
      .map(([id]) => ({ bookingid: id }));
    return send(res, 200, ids);
  }

  if (match) {
    const id = Number(match[1]);
    if (req.method === 'GET') {
      return bookings.has(id)
        ? send(res, 200, bookings.get(id))
        : send(res, 404, 'Not Found', 'text/plain');
    }
    if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
      if (!authorised(req)) return send(res, 403, 'Forbidden', 'text/plain');
      if (!bookings.has(id)) return send(res, 405, 'Method Not Allowed', 'text/plain');
      if (req.method === 'DELETE') {
        bookings.delete(id);
        return send(res, 201, 'Created', 'text/plain');
      }
      const body = await readBody(req);
      const next = req.method === 'PATCH' ? { ...bookings.get(id), ...body } : body;
      bookings.set(id, next);
      return send(res, 200, next);
    }
  }

  send(res, 404, 'Not Found', 'text/plain');
});

server.listen(PORT, () => console.log(`mock booker API on http://localhost:${PORT}`));
