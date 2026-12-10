// Tiny local stand-in for the public restful-booker API, so the API tests can run offline
// and in CI without depending on a shared public service. Same routes and status codes.
const http = require('http');

const PORT = process.env.MOCK_PORT || 3001;
const TOKEN = 'mock-token-abc123';
const bookings = new Map();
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
    bookings.set(bookingid, body);
    return send(res, 200, { bookingid, booking: body });
  }

  if (match) {
    const id = Number(match[1]);
    if (req.method === 'GET') {
      return bookings.has(id)
        ? send(res, 200, bookings.get(id))
        : send(res, 404, 'Not Found', 'text/plain');
    }
    if (req.method === 'PUT' || req.method === 'DELETE') {
      if (!authorised(req)) return send(res, 403, 'Forbidden', 'text/plain');
      if (!bookings.has(id)) return send(res, 405, 'Method Not Allowed', 'text/plain');
      if (req.method === 'DELETE') {
        bookings.delete(id);
        return send(res, 201, 'Created', 'text/plain');
      }
      const body = await readBody(req);
      bookings.set(id, body);
      return send(res, 200, body);
    }
  }

  send(res, 404, 'Not Found', 'text/plain');
});

server.listen(PORT, () => console.log(`mock booker API on http://localhost:${PORT}`));
