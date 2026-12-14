// Executable documentation of the backend contract (see docs/api.md).
import { describe, expect, it } from 'vitest';
import { todayIso } from './db';
import { matchPath } from './routes';

async function get(path: string, headers: Record<string, string> = {}) {
  const response = await fetch(path, { headers });
  return { status: response.status, body: await response.json() };
}

async function post(path: string, body: unknown) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

describe('POST /api/production-orders', () => {
  const valid = { productCode: 'PRD-A', quantity: 100, productionDate: todayIso() };

  it('creates an order', async () => {
    const res = await post('/api/production-orders', valid);
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^PO-/);
  });

  it('returns 422 with field errors', async () => {
    const res = await post('/api/production-orders', { ...valid, quantity: 9999, productionDate: '2000-01-01' });
    expect(res.status).toBe(422);
    expect(res.body.errors).toEqual([
      expect.objectContaining({ field: 'quantity', code: 'MAX_CAPACITY' }),
      expect.objectContaining({ field: 'productionDate', code: 'DATE_IN_PAST' }),
    ]);
  });

  it('returns 409 for a duplicate order', async () => {
    await post('/api/production-orders', valid);
    const res = await post('/api/production-orders', valid);
    expect(res.status).toBe(409);
    expect(res.body.errors[0]).toEqual(expect.objectContaining({ field: null, code: 'DUPLICATE_ORDER' }));
  });
});

describe('POST /api/quality-inspections', () => {
  const valid = { productCode: 'PRD-B', result: 'APPROVED', inspectionDate: todayIso() };

  it('creates an inspection', async () => {
    const res = await post('/api/quality-inspections', valid);
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^QI-/);
  });

  it('returns 400 with field errors', async () => {
    const res = await post('/api/quality-inspections', { ...valid, inspectionDate: '2999-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors).toEqual({ inspectionDate: 'Inspection date cannot be in the future.' });
  });

  it('returns 409 for a duplicate inspection', async () => {
    await post('/api/quality-inspections', valid);
    const res = await post('/api/quality-inspections', valid);
    expect(res.status).toBe(409);
    expect(typeof res.body.message).toBe('string');
  });
});

describe('POST /api/production-orders with batchNumber', () => {
  const valid = { productCode: 'PRD-C', quantity: 10, productionDate: todayIso() };

  it('stores a batch number when given', async () => {
    const res = await post('/api/production-orders', { ...valid, batchNumber: 'B-42' });
    expect(res.status).toBe(201);
    expect(res.body.batchNumber).toBe('B-42');
  });

  it('stores null when the batch number is missing or null', async () => {
    expect((await post('/api/production-orders', valid)).body.batchNumber).toBeNull();
    expect((await post('/api/production-orders', { ...valid, productCode: 'PRD-B', batchNumber: null })).body.batchNumber).toBeNull();
  });

  it.each([42, '', '   '])('returns 422 for an invalid batch number (%j)', async (batchNumber) => {
    const res = await post('/api/production-orders', { ...valid, batchNumber });
    expect(res.status).toBe(422);
    expect(res.body.errors).toEqual([expect.objectContaining({ field: 'batchNumber', code: 'INVALID_BATCH_NUMBER' })]);
  });
});

describe('GET /api/forms', () => {
  it('lists the forms for the navigation', async () => {
    const res = await get('/api/forms');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { id: 'production-order', title: 'Production Order' },
      { id: 'quality-inspection', title: 'Quality Inspection' },
      { id: 'quality-inspection-radio', title: 'Quality Inspection (radio)' },
    ]);
  });
});

describe('GET /api/forms/:id', () => {
  it('returns the base definition without a client', async () => {
    const res = await get('/api/forms/production-order');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 'production-order',
      title: 'Production Order',
      submit: { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' },
    });
    expect(res.body.fields.map((f: { name: string }) => f.name)).toEqual(['productCode', 'quantity', 'productionDate']);
  });

  it('applies the changes of the client named in X-Tenant', async () => {
    const res = await get('/api/forms/production-order', { 'X-Tenant': 'acme' });
    expect(res.body.fields.map((f: { name: string }) => f.name)).toEqual([
      'productCode',
      'quantity',
      'productionDate',
      'batchNumber',
    ]);
    expect(res.body.fields[1]).toMatchObject({ name: 'quantity', default: 500 });
    expect(res.body.fields[3]).toEqual({ name: 'batchNumber', type: 'text', label: 'Batch number', required: true });
  });

  it('does not leak one client\'s changes into the base form', async () => {
    await get('/api/forms/production-order', { 'X-Tenant': 'acme' });
    const res = await get('/api/forms/production-order');
    expect(res.body.fields).toHaveLength(3);
    expect(res.body.fields[1]).toMatchObject({ default: 100 });
  });

  it('returns the base definition for an unknown client', async () => {
    const base = await get('/api/forms/quality-inspection');
    const unknown = await get('/api/forms/quality-inspection', { 'X-Tenant': 'nobody' });
    expect(unknown.body).toEqual(base.body);
  });

  it('serves the inspection with Result as radio buttons, otherwise identical', async () => {
    const original = (await get('/api/forms/quality-inspection')).body;
    const radio = (await get('/api/forms/quality-inspection-radio')).body;

    expect(radio.title).toBe('Quality Inspection (radio)');
    expect(radio.submit).toEqual(original.submit);
    expect(radio.fields[1]).toEqual({ ...original.fields[1], type: 'radio' });
    expect([radio.fields[0], radio.fields[2]]).toEqual([original.fields[0], original.fields[2]]);
  });

  it('returns 404 for an unknown form', async () => {
    const res = await get('/api/forms/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Form nope not found' });
  });
});

describe('matchPath', () => {
  it('matches an exact path', () => {
    expect(matchPath('/api/forms', '/api/forms')).toEqual({});
  });

  it('reads :name segments, decoded', () => {
    expect(matchPath('/api/forms/:id', '/api/forms/production-order')).toEqual({ id: 'production-order' });
    expect(matchPath('/api/forms/:id', '/api/forms/a%20b')).toEqual({ id: 'a b' });
  });

  it.each([
    ['/api/forms/:id', '/api/forms'],
    ['/api/forms/:id', '/api/forms/'],
    ['/api/forms/:id', '/api/forms/a/b'],
    ['/api/forms/:id', '/api/forms/%E0'],
    ['/api/forms', '/api/products'],
  ])('does not match %s with %s', (pattern, path) => {
    expect(matchPath(pattern, path)).toBeNull();
  });
});
