/**
 * End-to-end checks against a real Supabase project (database + auth).
 * Off by default. Run with: RUN_INTEGRATION=1 bun test   (uses apps/api/.env)
 * Creates two throwaway users and deletes them, with their businesses, at the end.
 */
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { createClient } from '@supabase/supabase-js';

const enabled = process.env.RUN_INTEGRATION === '1';
// Each test makes several round trips to the remote database; 5 s (the default) is too tight.
setDefaultTimeout(30_000);

describe.skipIf(!enabled)('API flow against Supabase', () => {
  let app: typeof import('../src/app.ts').app;
  let db: typeof import('../src/lib/prisma.ts').prisma;
  let admin: typeof import('../src/lib/supabase.ts').supabase;
  const users: { id: string; token: string }[] = [];

  beforeAll(async () => {
    ({ app } = await import('../src/app.ts'));
    ({ prisma: db } = await import('../src/lib/prisma.ts'));
    ({ supabase: admin } = await import('../src/lib/supabase.ts'));

    for (const n of [1, 2]) {
      const email = `bt-test-${crypto.randomUUID()}@example.com`;
      const password = crypto.randomUUID();
      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { business_name: `Test Bakery ${n}`, phone: '+91 98765 43210' },
      });
      if (created.error) throw created.error;
      // Separate client so signing in does not change the admin client's auth state.
      const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const signedIn = await client.auth.signInWithPassword({ email, password });
      if (signedIn.error) throw signedIn.error;
      users.push({ id: created.data.user.id, token: signedIn.data.session.access_token });
    }
  });

  afterAll(async () => {
    for (const u of users) {
      await db.user.deleteMany({ where: { id: u.id } }); // cascades to the business and its data
      await admin.auth.admin.deleteUser(u.id);
    }
    await db.$disconnect();
  });

  const call = async (who: 0 | 1 | null, method: string, path: string, body?: unknown) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (who !== null) headers.authorization = `Bearer ${users[who]!.token}`;
    const res = await app.handle(
      new Request(`http://localhost${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }),
    );
    return { status: res.status, body: (await res.json()) as any };
  };

  let categoryId = '';
  let itemId = '';

  test('rejects requests without a valid token', async () => {
    expect((await call(null, 'GET', '/me')).status).toBe(401);
  });

  test('creates the business from the sign-up details on first request', async () => {
    const me = await call(0, 'GET', '/me');
    expect(me.status).toBe(200);
    expect(me.body.name).toBe('Test Bakery 1');
    expect(me.body.limits).toEqual({ maxCategories: 20, maxItemsPerCategory: 50 });
    expect(me.body.printReceipts).toBe(false);
  });

  test('receipt printing is a per-business setting, changed without touching the profile', async () => {
    const on = await call(0, 'PATCH', '/me', { printReceipts: true });
    expect(on.status).toBe(200);
    expect(on.body).toMatchObject({ printReceipts: true, name: 'Test Bakery 1' });
    expect((await call(1, 'GET', '/me')).body.printReceipts).toBe(false);
    expect((await call(0, 'PATCH', '/me', { printReceipts: 'yes' })).status).toBe(400);
  });

  test('category names are unique regardless of case and spacing', async () => {
    const created = await call(0, 'POST', '/categories', { name: 'Cheesecakes' });
    expect(created.status).toBe(201);
    categoryId = created.body.id;
    expect((await call(0, 'POST', '/categories', { name: '  cheesecakes ' })).status).toBe(409);
  });

  test('the category cap is enforced', async () => {
    const me = await call(0, 'GET', '/me');
    await db.business.update({ where: { id: me.body.id }, data: { maxCategories: 1 } });
    const blocked = await call(0, 'POST', '/categories', { name: 'Brownies' });
    expect(blocked.status).toBe(422);
    expect(blocked.body.code).toBe('limit_reached');
    await db.business.update({ where: { id: me.body.id }, data: { maxCategories: 20 } });
  });

  test('stock: no overselling, sales and adjustments are recorded', async () => {
    const item = await call(0, 'POST', '/items', {
      categoryId,
      name: 'Biscoff Cheesecake',
      price: 250.5,
      stock: 5,
      lowStockThreshold: 2,
    });
    expect(item.status).toBe(201);
    expect(item.body.price).toBe(250.5);
    itemId = item.body.id;

    const oversell = await call(0, 'POST', `/items/${itemId}/stock`, { type: 'sale', quantity: 6 });
    expect(oversell.status).toBe(409);
    expect(oversell.body.error).toBe('Only 5 left in stock');

    expect((await call(0, 'POST', `/items/${itemId}/stock`, { type: 'sale', quantity: 2 })).body.stock).toBe(3);
    expect((await call(0, 'POST', `/items/${itemId}/stock`, { type: 'adjustment', quantity: 10 })).body.stock).toBe(10);

    const history = await call(0, 'GET', `/movements?itemId=${itemId}`);
    expect(history.body.movements.map((m: any) => [m.type, m.quantity, m.stockAfter])).toEqual([
      ['adjustment', 7, 10],
      ['sale', -2, 3],
    ]);

    const sales = await call(0, 'GET', '/sales?days=7&tz=Asia%2FKolkata');
    expect(sales.body).toHaveLength(7);
    expect(sales.body.at(-1)).toMatchObject({ units: 2, revenue: 501 });
  });

  test('bills: several items, numbered, paid by cash and UPI, all or nothing', async () => {
    const second = await call(0, 'POST', '/items', { categoryId, name: 'Brownie', price: 100, stock: 3, lowStockThreshold: 0 });
    const brownieId = second.body.id;

    // One line oversells: nothing is sold, the other item keeps its stock.
    const oversell = await call(0, 'POST', '/bills', {
      lines: [
        { itemId, quantity: 1 },
        { itemId: brownieId, quantity: 4 },
      ],
      payment: { method: 'cash' },
    });
    expect(oversell.status).toBe(409);
    expect(oversell.body.error).toBe('Only 3 Brownie left in stock');

    const bill = await call(0, 'POST', '/bills', {
      lines: [
        { itemId, quantity: 2 },
        { itemId: brownieId, quantity: 1 },
      ],
      payment: { method: 'partial', upiAmount: 400 },
    });
    expect(bill.status).toBe(201);
    expect(bill.body).toMatchObject({ number: 1, total: 601, paidUpi: 400, paidCash: 201 });
    expect(bill.body.lines).toEqual([
      { itemId, name: 'Biscoff Cheesecake', quantity: 2, unitPrice: 250.5 },
      { itemId: brownieId, name: 'Brownie', quantity: 1, unitPrice: 100 },
    ]);

    const next = await call(0, 'POST', '/bills', { lines: [{ itemId: brownieId, quantity: 1 }], payment: { method: 'upi' } });
    expect(next.body).toMatchObject({ number: 2, total: 100, paidUpi: 100, paidCash: 0 });

    const items = (await call(0, 'GET', '/items')).body;
    expect(items.find((i: any) => i.id === itemId).stock).toBe(8);
    expect(items.find((i: any) => i.id === brownieId).stock).toBe(1);

    const history = await call(0, 'GET', `/movements?itemId=${itemId}`);
    expect(history.body.movements[0]).toMatchObject({ type: 'sale', quantity: -2, stockAfter: 8, bill: { number: 1, paidCash: 201, paidUpi: 400 } });
    expect(history.body.movements.at(-1).bill).toBeNull();

    // Another business cannot sell these items.
    expect((await call(1, 'POST', '/bills', { lines: [{ itemId, quantity: 1 }], payment: { method: 'cash' } })).status).toBe(404);
  });

  test('another business can neither see nor change this data', async () => {
    expect((await call(1, 'GET', '/items')).body).toEqual([]);
    expect((await call(1, 'GET', '/categories')).body).toEqual([]);
    expect((await call(1, 'POST', `/items/${itemId}/stock`, { type: 'sale', quantity: 1 })).status).toBe(404);
    expect((await call(1, 'PATCH', `/categories/${categoryId}`, { name: 'Hacked' })).status).toBe(404);
    const intoForeignCategory = await call(1, 'POST', '/items', {
      categoryId,
      name: 'Sneaky',
      price: 1,
      stock: 1,
      lowStockThreshold: 0,
    });
    expect(intoForeignCategory.status).toBe(404);
  });

  test('deleting archives: items disappear but the sales history stays', async () => {
    expect((await call(0, 'DELETE', `/categories/${categoryId}`)).status).toBe(200);
    expect((await call(0, 'GET', '/items')).body).toEqual([]);
    expect((await call(0, 'GET', '/movements')).body.movements).toHaveLength(5);
    // The name is free again once archived.
    expect((await call(0, 'POST', '/categories', { name: 'Cheesecakes' })).status).toBe(201);
  });
});
