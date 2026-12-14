// Runs against the in-browser mock server installed by src/test/setup.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson, NETWORK_ERROR, submit, type SubmitConfig } from './http';

const productionOrders: SubmitConfig = {
  method: 'POST',
  url: '/api/production-orders',
  errorFormat: 'errors-array',
};

const qualityInspections: SubmitConfig = {
  method: 'POST',
  url: '/api/quality-inspections',
  errorFormat: 'field-errors-map',
};

// Fixed dates that always satisfy the backend rules: production dates can't be in the past,
// inspection dates can't be in the future.
const validOrder = { productCode: 'PRD-A', quantity: 100, productionDate: '2999-01-01' };
const validInspection = { productCode: 'PRD-B', result: 'APPROVED', inspectionDate: '2000-01-01' };

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('submit to POST /api/production-orders', () => {
  it('returns the created record on 201', async () => {
    const result = await submit<{ id: string }>(productionOrders, validOrder);

    expect(result).toEqual({ ok: true, data: expect.objectContaining({ id: expect.stringMatching(/^PO-/) }) });
  });

  it('returns field errors on 422', async () => {
    const result = await submit(productionOrders, { ...validOrder, quantity: 9999, productionDate: '2000-01-01' });

    expect(result).toEqual({
      ok: false,
      error: {
        kind: 'validation',
        fieldErrors: {
          quantity: 'Quantity exceeds the plant capacity (5000).',
          productionDate: 'Production date cannot be in the past.',
        },
        formErrors: [],
      },
    });
  });

  it('returns a conflict on 409', async () => {
    await submit(productionOrders, validOrder);
    const result = await submit(productionOrders, validOrder);

    expect(result).toEqual({
      ok: false,
      error: { kind: 'conflict', message: expect.stringContaining('already exists') },
    });
  });
});

describe('submit to POST /api/quality-inspections', () => {
  it('returns the created record on 201', async () => {
    const result = await submit<{ id: string }>(qualityInspections, validInspection);

    expect(result).toEqual({ ok: true, data: expect.objectContaining({ id: expect.stringMatching(/^QI-/) }) });
  });

  it('returns field errors on 400', async () => {
    const result = await submit(qualityInspections, { ...validInspection, inspectionDate: '2999-01-01' });

    expect(result).toEqual({
      ok: false,
      error: {
        kind: 'validation',
        fieldErrors: { inspectionDate: 'Inspection date cannot be in the future.' },
        formErrors: [],
      },
    });
  });

  it('returns a conflict on 409', async () => {
    await submit(qualityInspections, validInspection);
    const result = await submit(qualityInspections, validInspection);

    expect(result).toEqual({
      ok: false,
      error: { kind: 'conflict', message: expect.stringContaining('already has an inspection') },
    });
  });
});

describe('submit failures outside the contract', () => {
  it('returns unexpected on 404 for an unknown endpoint', async () => {
    const result = await submit({ ...productionOrders, url: '/api/does-not-exist' }, validOrder);

    expect(result).toEqual({
      ok: false,
      error: { kind: 'unexpected', message: 'Something went wrong. Please try again.' },
    });
  });

  // The only test that stubs fetch: the mock server can't simulate a request that never gets a response.
  it('returns unexpected when the network fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const result = await submit(productionOrders, validOrder);

    expect(result).toEqual({ ok: false, error: { kind: 'unexpected', message: NETWORK_ERROR } });
  });

  it('falls back to generic messages when the error body is not JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 422 }));

    const result = await submit(productionOrders, validOrder);

    expect(result).toEqual({
      ok: false,
      error: { kind: 'validation', fieldErrors: {}, formErrors: ['Some fields are invalid.'] },
    });
  });

  it('sends the payload as JSON with the configured method', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');

    await submit(productionOrders, validOrder);

    expect(spy).toHaveBeenCalledWith('/api/production-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validOrder),
    });
  });
});

describe('getJson', () => {
  it('returns the parsed body', async () => {
    await expect(getJson('/api/products')).resolves.toEqual([
      { code: 'PRD-A', name: 'Product A' },
      { code: 'PRD-B', name: 'Product B' },
      { code: 'PRD-C', name: 'Product C' },
    ]);
  });

  it('throws on a non-2xx status', async () => {
    await expect(getJson('/api/nowhere')).rejects.toThrow('GET /api/nowhere failed with status 404');
  });

  it('passes the abort signal to fetch', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const controller = new AbortController();

    await getJson('/api/products', controller.signal);

    expect(spy).toHaveBeenCalledWith('/api/products', { signal: controller.signal, headers: {} });
  });
});

describe('tenant header', () => {
  it('sends X-Tenant on reads and submits when the page URL names a client', async () => {
    window.history.replaceState(null, '', '/?tenant=acme');
    const spy = vi.spyOn(globalThis, 'fetch');

    await getJson('/api/products');
    await submit(productionOrders, validOrder);

    expect(spy.mock.calls[0][1]?.headers).toEqual({ 'X-Tenant': 'acme' });
    expect(spy.mock.calls[1][1]?.headers).toEqual({ 'Content-Type': 'application/json', 'X-Tenant': 'acme' });
  });

  it.each(['/', '/?tenant=', '/?tenant=%20'])('sends no X-Tenant for %s', async (url) => {
    window.history.replaceState(null, '', url);
    const spy = vi.spyOn(globalThis, 'fetch');

    await getJson('/api/products');

    expect(spy.mock.calls[0][1]?.headers).toEqual({});
  });
});
