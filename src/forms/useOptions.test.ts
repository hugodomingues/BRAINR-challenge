// Runs against the in-browser mock server installed by src/test/setup.ts.
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Option, OptionsSource } from './types';
import { OPTIONS_ERROR, useOptions } from './useOptions';

const products: OptionsSource = { source: '/api/products', value: 'code', label: 'name' };

const productOptions: Option[] = [
  { value: 'PRD-A', label: 'Product A' },
  { value: 'PRD-B', label: 'Product B' },
  { value: 'PRD-C', label: 'Product C' },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useOptions', () => {
  it('returns static options at once, without a request', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const options: Option[] = [{ value: 'APPROVED', label: 'Approved' }];

    const { result } = renderHook(() => useOptions(options));

    expect(result.current).toEqual({ status: 'ready', options });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('loads options from an endpoint', async () => {
    const { result } = renderHook(() => useOptions(products));

    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', options: productOptions }));
  });

  it('fails when the endpoint does not exist', async () => {
    const { result } = renderHook(() => useOptions({ ...products, source: '/api/nowhere' }));

    await waitFor(() => expect(result.current).toEqual({ status: 'failed', message: OPTIONS_ERROR }));
  });

  // The next two tests stub fetch: the mock server can't produce these failures.
  it('fails when the network fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { result } = renderHook(() => useOptions(products));

    await waitFor(() => expect(result.current).toEqual({ status: 'failed', message: OPTIONS_ERROR }));
  });

  it('fails when the endpoint does not return a list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ products: [] }));

    const { result } = renderHook(() => useOptions(products));

    await waitFor(() => expect(result.current).toEqual({ status: 'failed', message: OPTIONS_ERROR }));
  });

  it('does not refetch when the same source is passed as a new object', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { result, rerender } = renderHook(({ source }) => useOptions(source), {
      initialProps: { source: { ...products } },
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    rerender({ source: { ...products } });

    expect(result.current).toEqual({ status: 'ready', options: productOptions });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('loads again, without showing the old options, when the source changes', async () => {
    const { result, rerender } = renderHook(({ source }) => useOptions(source), {
      initialProps: { source: products },
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    // Same endpoint, but the label now comes from `code`.
    rerender({ source: { ...products, label: 'code' } });

    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'ready',
        options: [
          { value: 'PRD-A', label: 'PRD-A' },
          { value: 'PRD-B', label: 'PRD-B' },
          { value: 'PRD-C', label: 'PRD-C' },
        ],
      }),
    );
  });

  it('aborts the request when unmounted', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { unmount } = renderHook(() => useOptions(products));

    unmount();

    const init = fetchSpy.mock.calls[0]?.[1];
    expect(init?.signal?.aborted).toBe(true);
  });
});
