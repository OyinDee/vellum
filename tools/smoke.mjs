/**
 * End-to-end smoke test for the Vellum API.
 * Requires the API on :4000, the realtime service on :4100 and seeded data.
 *
 *   node tools/smoke.mjs
 */
const API = process.env.API_URL || 'http://localhost:4000/api';
const RT = process.env.REALTIME_HTTP || 'http://localhost:4100';

let passed = 0;
let failed = 0;

function check(condition, label, detail) {
  if (condition) {
    passed++;
    console.log(`  PASS  ${label}`);
  } else {
    failed++;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function req(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

async function login(email) {
  const res = await req('/auth/login', {
    method: 'POST',
    body: { email, password: 'password123' },
  });
  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return res.data;
}

const money = (c) => `$${(c / 100).toFixed(2)}`;

async function main() {
  console.log('\nVellum smoke test\n=================');

  console.log('\n[health]');
  const health = await req('/health');
  check(health.status === 200, 'API /health returns 200');
  check(health.data?.database === 'up', 'database is up');

  const rtHealth = await fetch(`${RT}/health`).then((r) => r.json()).catch(() => null);
  check(rtHealth?.status === 'ok', 'realtime /health returns ok');

  const badPublish = await fetch(`${RT}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'x', notification: {} }),
  });
  check(badPublish.status === 401, 'realtime /publish rejects unsigned calls');

  console.log('\n[auth]');
  const ada = await login('ada@vellum.market');
  check(Boolean(ada.token), 'ada signs in');
  const nadia = await login('nadia@vellum.market');
  check(Boolean(nadia.token), 'nadia signs in');

  const badLogin = await req('/auth/login', {
    method: 'POST',
    body: { email: 'ada@vellum.market', password: 'wrong-password' },
  });
  check(badLogin.status === 401, 'wrong password is rejected with 401');

  const malformed = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ not json',
  });
  check(malformed.status === 400, 'malformed JSON returns 400, not a crash');

  console.log('\n[catalogue]');
  const list = await req('/listings?pageSize=3');
  check(list.status === 200 && list.data.items.length > 0, 'listings paginate');
  const search = await req('/listings?q=marlow');
  check(search.data.items.length > 0, 'search finds the Marlow typeface');
  const detail = await req(`/listings/${list.data.items[0].slug}`);
  check(Boolean(detail.data?.seller?.handle), 'listing detail includes the seller');

  const nadiaListing = (await req('/listings?seller=nadiahaddad&pageSize=1')).data.items[0];
  check(Boolean(nadiaListing), 'found a listing by nadia');

  console.log('\n[escrow: happy path]');
  const walletBefore = (await req('/wallet', { token: nadia.token })).data.balanceCents;

  const order = await req('/orders', {
    method: 'POST',
    token: ada.token,
    body: { listingId: nadiaListing.id, license: 'COMMERCIAL' },
  });
  check(order.status === 201 && order.data.status === 'PENDING_PAYMENT', 'order created as PENDING_PAYMENT');

  const funded = await req(`/orders/${order.data.id}/pay`, { method: 'POST', token: ada.token });
  check(funded.data?.status === 'FUNDS_HELD', 'buyer funds escrow → FUNDS_HELD');

  const doublePay = await req(`/orders/${order.data.id}/pay`, { method: 'POST', token: ada.token });
  check(doublePay.status === 400, 'paying twice is refused');

  const delivered = await req(`/orders/${order.data.id}/deliver`, { method: 'POST', token: nadia.token });
  check(delivered.data?.status === 'DELIVERED', 'seller delivers → DELIVERED');
  check(Boolean(delivered.data?.releaseDueAt), 'delivery sets the auto-release deadline');

  const cert = await fetch(`${API}/orders/${order.data.id}/download`, {
    headers: { Authorization: `Bearer ${ada.token}` },
  });
  const certText = await cert.text();
  check(cert.status === 200 && certText.includes('LICENSE CERTIFICATE'), 'license certificate downloads after delivery');

  const released = await req(`/orders/${order.data.id}/release`, { method: 'POST', token: ada.token });
  check(released.data?.status === 'RELEASED', 'buyer releases → RELEASED');

  const walletAfter = (await req('/wallet', { token: nadia.token })).data.balanceCents;
  check(
    walletAfter - walletBefore === nadiaListing.priceCents - Math.round(nadiaListing.priceCents * 0.05),
    `seller paid the exact 5%-fee payout (${money(walletAfter - walletBefore)})`,
  );

  const timeline = released.data.events.map((e) => e.kind);
  check(
    JSON.stringify(timeline) === JSON.stringify(['ORDER_CREATED', 'FUNDS_HELD', 'DELIVERED', 'RELEASED']),
    'escrow timeline records every transition',
  );

  const review = await req('/listings/reviews', {
    method: 'POST',
    token: ada.token,
    body: { orderId: order.data.id, rating: 5, body: 'Smoke-tested end to end.' },
  });
  check(review.status === 201, 'buyer can review a released order');

  console.log('\n[escrow: dispute → refund]');
  const order2 = await req('/orders', {
    method: 'POST',
    token: ada.token,
    body: { listingId: nadiaListing.id, license: 'PERSONAL' },
  });
  await req(`/orders/${order2.data.id}/pay`, { method: 'POST', token: ada.token });
  await req(`/orders/${order2.data.id}/deliver`, { method: 'POST', token: nadia.token });

  const walletBeforeRefund = (await req('/wallet', { token: ada.token })).data.balanceCents;
  const disputed = await req(`/orders/${order2.data.id}/dispute`, {
    method: 'POST',
    token: ada.token,
    body: { note: 'Smoke test dispute.' },
  });
  check(disputed.data?.status === 'DISPUTED', 'buyer opens dispute → DISPUTED');

  const frozenRelease = await req(`/orders/${order2.data.id}/release`, { method: 'POST', token: ada.token });
  check(frozenRelease.status === 400, 'release is blocked while disputed');

  const resolved = await req(`/orders/${order2.data.id}/resolve`, {
    method: 'POST',
    token: nadia.token,
    body: { resolution: 'REFUND', note: 'Agreed in smoke test.' },
  });
  check(resolved.data?.status === 'REFUNDED', 'dispute resolves to REFUNDED');

  const walletAfterRefund = (await req('/wallet', { token: ada.token })).data.balanceCents;
  check(walletAfterRefund === walletBeforeRefund + order2.data.amountCents, 'buyer refunded the full amount');

  console.log('\n[studio]');
  const created = await req('/listings', {
    method: 'POST',
    token: nadia.token,
    body: {
      title: 'Smoke Test Template',
      summary: 'A listing created by the automated smoke test.',
      description:
        'This listing exists only for the smoke test. It is created and deleted by tools/smoke.mjs, so it never appears in a seeded marketplace.',
      kind: 'TEMPLATE',
      priceCents: 4200,
      tags: ['test'],
      license: 'PERSONAL',
      fileLabel: 'smoke.zip',
    },
  });
  check(created.status === 201 && created.data.slug, 'creator publishes a listing');

  const foreignDelete = await req(`/listings/${created.data.id}`, { method: 'DELETE', token: ada.token });
  check(foreignDelete.status === 403, 'another user cannot delete it');

  const deleted = await req(`/listings/${created.data.id}`, { method: 'DELETE', token: nadia.token });
  check(deleted.status === 200, 'owner deletes the listing');

  console.log('\n[security]');
  const noToken = await req('/orders');
  check(noToken.status === 401, 'protected routes require a token');
  const badToken = await req('/orders', { token: 'not-a-real-token' });
  check(badToken.status === 401, 'invalid token is rejected');

  console.log(`\n=================\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('\nSmoke test crashed:', err.message);
  process.exit(1);
});
