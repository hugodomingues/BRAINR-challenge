// Runs against the in-browser mock server installed by src/test/setup.ts.
// Most behaviour (abort, same key, key change) is also covered through useOptions.test.ts.
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useResource } from './useResource';

const asList = (body: unknown) => {
  if (!Array.isArray(body)) throw new Error('not a list');
  return body.length;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useResource', () => {
  it('stays idle, without a request, when the URL is null', () => {
    const spy = vi.spyOn(globalThis, 'fetch');

    const { result } = renderHook(() => useResource(null, asList));

    expect(result.current).toEqual({ status: 'idle' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('loads, then returns the parsed data', async () => {
    const { result } = renderHook(() => useResource('/api/products', asList));

    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 3 }));
  });

  it('fails when parse throws', async () => {
    const { result } = renderHook(() => useResource('/api/forms/production-order', asList));

    await waitFor(() => expect(result.current).toEqual({ status: 'failed' }));
  });

  it('fails on a non-2xx status', async () => {
    const { result } = renderHook(() => useResource('/api/forms/nope', asList));

    await waitFor(() => expect(result.current).toEqual({ status: 'failed' }));
  });

  it('loads again when the URL changes, and shows the new data', async () => {
    const asIs = (body: unknown) => body;
    const { result, rerender } = renderHook(({ url }) => useResource(url, asIs), {
      initialProps: { url: '/api/products' },
    });
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', data: expect.arrayContaining([expect.objectContaining({ code: 'PRD-A' })]) }),
    );

    rerender({ url: '/api/forms' });

    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'ready',
        data: expect.arrayContaining([expect.objectContaining({ id: 'production-order' })]),
      }),
    );
  });
});
