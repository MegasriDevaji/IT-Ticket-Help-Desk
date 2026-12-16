process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
const assert = require('assert');
const http = require('http');
const { app } = require('../server');
const { verifyPassword } = require('../config/users');
const Ticket = require('../models/Ticket');

const request = (server, method, path, body, token) =>
  new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const address = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        method,
        path,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });

const run = async () => {
  assert.strictEqual(await verifyPassword('password',
    '$2a$12$W.LLKfttGd30dnYCO2dYYOXSa/1MzYUY4Eft6M8USlxlubBjFk7V.'), true);

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  const login = await request(server, 'POST', '/api/auth/login', {
    username: 'employee1',
    password: 'password'
  });
  assert.strictEqual(login.status, 200);
  assert.strictEqual(login.body.user.role, 'user');
  assert.ok(login.body.token);

  const originalFind = Ticket.find;
  const originalCreate = Ticket.create;
  let createdTicket;
  let createTicket;
  try {
    Ticket.find = () => ({ select: async () => [] });
    Ticket.create = async (ticket) => {
      createdTicket = ticket;
      return { ...ticket, status: 'New', createdAt: new Date() };
    };
    createTicket = await request(server, 'POST', '/api/tickets', {
      category: 'Hardware issue',
      title: 'Laptop not starting',
      description: 'My laptop does not turn on.',
      claimedUrgency: 'High'
    }, login.body.token);
  } finally {
    Ticket.find = originalFind;
    Ticket.create = originalCreate;
  }
  assert.strictEqual(createTicket.status, 201);
  assert.strictEqual(createdTicket.requesterName, login.body.user.name);
  assert.strictEqual(createdTicket.requesterId, login.body.user.id);

  const technicianLogin = await request(server, 'POST', '/api/auth/login', {
    username: 'tech1',
    password: 'password'
  });
  assert.strictEqual(technicianLogin.status, 200);
  const originalFindById = Ticket.findById;
  const reopenedTicket = {
    _id: '507f1f77bcf86cd799439011',
    assigneeId: technicianLogin.body.user.id,
    status: 'Reopened',
    createdAt: new Date(),
    save: async () => {}
  };
  let updatedTicket;
  try {
    Ticket.findById = async () => reopenedTicket;
    updatedTicket = await request(server, 'PATCH', '/api/tickets/507f1f77bcf86cd799439011/action', {
      action: 'updateStatus',
      status: 'In Progress'
    }, technicianLogin.body.token);
  } finally {
    Ticket.findById = originalFindById;
  }
  assert.strictEqual(updatedTicket.status, 200);
  assert.strictEqual(updatedTicket.body.status, 'In Progress');

  const otherEmployeeLogin = await request(server, 'POST', '/api/auth/login', {
    username: 'employee2',
    password: 'password'
  });
  assert.strictEqual(otherEmployeeLogin.status, 200);

  const resolvedTicket = {
    _id: '507f1f77bcf86cd799439012',
    requesterId: login.body.user.id,
    requesterName: login.body.user.name,
    assigneeId: technicianLogin.body.user.id,
    status: 'Resolved',
    resolutionNotes: 'Replaced battery',
    resolvedAt: new Date(),
    comments: [],
    createdAt: new Date(),
    save: async () => {}
  };
  let techReopen;
  let otherUserReopen;
  let requesterReopen;
  try {
    Ticket.findById = async () => resolvedTicket;
    techReopen = await request(server, 'PATCH', '/api/tickets/507f1f77bcf86cd799439012/action', {
      action: 'reopen'
    }, technicianLogin.body.token);
    otherUserReopen = await request(server, 'PATCH', '/api/tickets/507f1f77bcf86cd799439012/action', {
      action: 'reopen',
      reason: 'Still failing'
    }, otherEmployeeLogin.body.token);
    requesterReopen = await request(server, 'PATCH', '/api/tickets/507f1f77bcf86cd799439012/action', {
      action: 'reopen',
      reason: 'Issue came back after restart'
    }, login.body.token);
  } finally {
    Ticket.findById = originalFindById;
  }
  assert.strictEqual(techReopen.status, 403);
  assert.strictEqual(otherUserReopen.status, 403);
  assert.strictEqual(requesterReopen.status, 200);
  assert.strictEqual(requesterReopen.body.status, 'Reopened');
  assert.strictEqual(requesterReopen.body.resolvedAt, null);
  assert.ok(requesterReopen.body.comments.some((c) => c.message.includes('Issue came back after restart')));

  const unauthorizedCreate = await request(server, 'POST', '/api/tickets', {}, login.body.token);
  assert.strictEqual(unauthorizedCreate.status, 400);

  const unauthorizedList = await request(server, 'GET', '/api/tickets');
  assert.strictEqual(unauthorizedList.status, 401);

  const unauthorizedDetails = await request(
    server,
    'GET',
    '/api/tickets/507f1f77bcf86cd799439011'
  );
  assert.strictEqual(unauthorizedDetails.status, 401);

  const unauthorizedAction = await request(
    server,
    'PATCH',
    '/api/tickets/507f1f77bcf86cd799439011/action',
    { action: 'accept' }
  );
  assert.strictEqual(unauthorizedAction.status, 401);

  const missingManager = await request(server, 'GET', '/api/manager/dashboard', null, login.body.token);
  assert.strictEqual(missingManager.status, 403);

  server.close();
  console.log('API smoke tests passed');
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
