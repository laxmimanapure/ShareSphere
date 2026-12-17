import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Resource } from '../src/models/Resource.js';
import { BorrowRequest } from '../src/models/BorrowRequest.js';
import { RequestEvent } from '../src/models/RequestEvent.js';
import { Rating } from '../src/models/Rating.js';
import { addDaysLocal, getTodayLocal } from '../src/utils/dates.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('ShareSphere API (sharesphere_test)', () => {
  let ownerToken;
  let ownerId;
  let borrowerToken;
  let borrowerId;
  let borrower2Token;
  let resourceId;

  const today = getTodayLocal();
  const tomorrow = addDaysLocal(today, 1);
  const in3Days = addDaysLocal(today, 3);
  const in5Days = addDaysLocal(today, 5);
  const yesterday = addDaysLocal(today, -1);

  before(async () => {
    await connectDB('sharesphere_test');
    await Promise.all([
      Rating.deleteMany({}),
      RequestEvent.deleteMany({}),
      BorrowRequest.deleteMany({}),
      Resource.deleteMany({}),
      User.deleteMany({}),
    ]);

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    await Promise.all([
      Rating.deleteMany({}),
      RequestEvent.deleteMany({}),
      BorrowRequest.deleteMany({}),
      Resource.deleteMany({}),
      User.deleteMany({}),
    ]);
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it('registers, logs in, and never exposes passwordHash', async () => {
    const reg1 = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Owner One',
        email: 'owner@test.demo',
        password: 'password123',
        community: 'North Hostel',
        location: 'Room 101',
      },
    });
    assert.equal(reg1.status, 201);
    assert.ok(reg1.data.token);
    assert.equal(reg1.data.user.passwordHash, undefined);
    ownerToken = reg1.data.token;
    ownerId = reg1.data.user._id;

    // Duplicate email -> 409
    const dup = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Owner Dup',
        email: 'owner@test.demo',
        password: 'password123',
        community: 'North Hostel',
        location: 'Room 102',
      },
    });
    assert.equal(dup.status, 409);

    const reg2 = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Borrower Two',
        email: 'borrower@test.demo',
        password: 'password123',
        community: 'South Hostel',
        location: 'Room 202',
      },
    });
    assert.equal(reg2.status, 201);
    borrowerToken = reg2.data.token;
    borrowerId = reg2.data.user._id;

    const reg3 = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Borrower Three',
        email: 'borrower3@test.demo',
        password: 'password123',
        community: 'East Wing',
        location: 'Room 303',
      },
    });
    assert.equal(reg3.status, 201);
    borrower2Token = reg3.data.token;

    const login = await api('/auth/login', {
      method: 'POST',
      body: { email: 'owner@test.demo', password: 'password123' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.passwordHash, undefined);

    const me = await api('/auth/me', { token: ownerToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'owner@test.demo');

    const unauth = await api('/auth/me');
    assert.equal(unauth.status, 401);
  });

  it('creates, filters, updates resources and enforces owner permissions', async () => {
    const created = await api('/resources', {
      method: 'POST',
      token: ownerToken,
      body: {
        title: 'Sony Mirrorless Camera',
        description: 'Compact camera with 35mm lens for campus projects.',
        category: 'Electronics',
        condition: 'Like New',
        tags: ['camera', 'sony', 'photography'],
        estimatedValue: 45000,
        maxDays: 5,
        pickupLocation: 'North Hostel Gate',
      },
    });
    assert.equal(created.status, 201);
    resourceId = created.data.resource._id;

    // Non-owner cannot edit
    const forbidden = await api(`/resources/${resourceId}`, {
      method: 'PATCH',
      token: borrowerToken,
      body: { title: 'Hacked Title' },
    });
    assert.equal(forbidden.status, 403);

    // Search & category filter
    const searchRes = await api('/resources?search=Sony&category=Electronics&availability=available');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.resources.length, 1);
    assert.equal(searchRes.data.resources[0].availability.status, 'AVAILABLE');

    // Non-matching category filter
    const emptyRes = await api('/resources?category=Kitchen');
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.data.resources.length, 0);

    // Public profile hides email
    const pubUser = await api(`/users/${ownerId}`, { token: borrowerToken });
    assert.equal(pubUser.status, 200);
    assert.equal(pubUser.data.user.email, undefined);
  });

  it('enforces borrow date rules, overlap 409, and auto-reject on approval', async () => {
    // Cannot borrow own item
    const ownReq = await api('/requests', {
      method: 'POST',
      token: ownerToken,
      body: { resourceId, startDate: tomorrow, dueDate: in3Days },
    });
    assert.equal(ownReq.status, 400);

    // Cannot borrow in past
    const pastReq = await api('/requests', {
      method: 'POST',
      token: borrowerToken,
      body: { resourceId, startDate: yesterday, dueDate: today },
    });
    assert.equal(pastReq.status, 400);

    // Cannot exceed maxDays (5)
    const tooLong = await api('/requests', {
      method: 'POST',
      token: borrowerToken,
      body: { resourceId, startDate: tomorrow, dueDate: addDaysLocal(tomorrow, 10) },
    });
    assert.equal(tooLong.status, 400);

    // Borrower 1 creates pending request
    const req1 = await api('/requests', {
      method: 'POST',
      token: borrowerToken,
      body: { resourceId, startDate: tomorrow, dueDate: in3Days, message: 'Need for weekend' },
    });
    assert.equal(req1.status, 201);
    const req1Id = req1.data.request._id;

    // Same borrower overlapping pending -> 409
    const dupPending = await api('/requests', {
      method: 'POST',
      token: borrowerToken,
      body: { resourceId, startDate: tomorrow, dueDate: in3Days },
    });
    assert.equal(dupPending.status, 409);

    // Borrower 2 creates overlapping pending request
    const req2 = await api('/requests', {
      method: 'POST',
      token: borrower2Token,
      body: { resourceId, startDate: tomorrow, dueDate: in5Days, message: 'Also need it' },
    });
    assert.equal(req2.status, 201);
    const req2Id = req2.data.request._id;

    // Non-owner cannot approve
    const badApprove = await api(`/requests/${req1Id}/approve`, {
      method: 'PATCH',
      token: borrowerToken,
    });
    assert.equal(badApprove.status, 403);

    // Owner approves req1 -> auto-rejects req2
    const approved = await api(`/requests/${req1Id}/approve`, {
      method: 'PATCH',
      token: ownerToken,
      body: { note: 'See you tomorrow!' },
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.data.request.status, 'APPROVED');

    const req2Check = await api(`/requests/${req2Id}`, { token: borrower2Token });
    assert.equal(req2Check.status, 200);
    assert.equal(req2Check.data.request.status, 'REJECTED');

    // New request overlapping approved dates -> 409
    const overlapApproved = await api('/requests', {
      method: 'POST',
      token: borrower2Token,
      body: { resourceId, startDate: in3Days, dueDate: in5Days },
    });
    assert.equal(overlapApproved.status, 409);

    // Email is now visible to counterparty of approved loan
    const ownerProfileForBorrower = await api(`/users/${ownerId}`, { token: borrowerToken });
    assert.equal(ownerProfileForBorrower.data.user.email, 'owner@test.demo');

    // Delete blocked during active/approved loan -> 409
    const delBlocked = await api(`/resources/${resourceId}`, {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(delBlocked.status, 409);

    // Borrower cancels approved before startDate
    const cancelled = await api(`/requests/${req1Id}/cancel`, {
      method: 'PATCH',
      token: borrowerToken,
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.request.status, 'CANCELLED');
  });

  it('completes full borrow -> mark-returned -> confirm-return -> rating flow', async () => {
    // Request starting today so it can be marked returned
    const reqRes = await api('/requests', {
      method: 'POST',
      token: borrowerToken,
      body: { resourceId, startDate: today, dueDate: in3Days, message: 'Borrowing today' },
    });
    assert.equal(reqRes.status, 201);
    const reqId = reqRes.data.request._id;

    const appRes = await api(`/requests/${reqId}/approve`, {
      method: 'PATCH',
      token: ownerToken,
    });
    assert.equal(appRes.status, 200);

    // Cannot rate before RETURNED
    const earlyRate = await api(`/requests/${reqId}/rating`, {
      method: 'POST',
      token: borrowerToken,
      body: { score: 5, comment: 'Too early' },
    });
    assert.equal(earlyRate.status, 400);

    // Borrower marks returned
    const markRes = await api(`/requests/${reqId}/mark-returned`, {
      method: 'PATCH',
      token: borrowerToken,
    });
    assert.equal(markRes.status, 200);
    assert.equal(markRes.data.request.status, 'RETURN_PENDING');

    // Owner confirms return
    const confirmRes = await api(`/requests/${reqId}/confirm-return`, {
      method: 'PATCH',
      token: ownerToken,
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.data.request.status, 'RETURNED');

    // Both participants rate once
    const r1 = await api(`/requests/${reqId}/rating`, {
      method: 'POST',
      token: borrowerToken,
      body: { score: 5, comment: 'Great camera!' },
    });
    assert.equal(r1.status, 201);

    const r1Dup = await api(`/requests/${reqId}/rating`, {
      method: 'POST',
      token: borrowerToken,
      body: { score: 4, comment: 'Duplicate' },
    });
    assert.equal(r1Dup.status, 409);

    const r2 = await api(`/requests/${reqId}/rating`, {
      method: 'POST',
      token: ownerToken,
      body: { score: 5, comment: 'Returned on time!' },
    });
    assert.equal(r2.status, 201);

    // Non-participant cannot rate
    const r3 = await api(`/requests/${reqId}/rating`, {
      method: 'POST',
      token: borrower2Token,
      body: { score: 1, comment: 'Outsider' },
    });
    assert.equal(r3.status, 403);

    // Soft delete works now that loan is returned, and rejects pending requests
    const pendingBeforeDelete = await api('/requests', {
      method: 'POST',
      token: borrower2Token,
      body: { resourceId, startDate: tomorrow, dueDate: in3Days },
    });
    assert.equal(pendingBeforeDelete.status, 201);

    const delOk = await api(`/resources/${resourceId}`, {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(delOk.status, 200);

    const pendingAfterDelete = await api(`/requests/${pendingBeforeDelete.data.request._id}`, {
      token: borrower2Token,
    });
    assert.equal(pendingAfterDelete.data.request.status, 'REJECTED');
  });

  it('returns dashboard, impact, public-stats, and AI fallback/match responses', async () => {
    const [pub, dash, imp, aiMatch, aiAssist] = await Promise.all([
      api('/public-stats'),
      api('/dashboard', { token: borrowerToken }),
      api('/impact'),
      api('/ai/match', { method: 'POST', body: { need: 'need a camera for weekend' } }),
      api('/ai/listing-assist', {
        method: 'POST',
        token: ownerToken,
        body: { title: 'Bosch Cordless Drill', notes: 'Includes 20 bits' },
      }),
    ]);

    assert.equal(pub.status, 200);
    assert.ok(typeof pub.data.membersCount === 'number');

    assert.equal(dash.status, 200);
    assert.ok(Array.isArray(dash.data.borrowing));

    assert.equal(imp.status, 200);
    assert.ok(Array.isArray(imp.data.categoryBreakdown));

    assert.equal(aiMatch.status, 200);
    assert.ok(['ai', 'basic'].includes(aiMatch.data.mode));

    assert.equal(aiAssist.status, 200);
    assert.ok(aiAssist.data.suggestion.category);
  });
});
