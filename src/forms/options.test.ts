import { describe, expect, it } from 'vitest';
import { toOptions } from './options';
import type { OptionsSource } from './types';

const products: OptionsSource = { source: '/api/products', value: 'code', label: 'name' };

describe('toOptions', () => {
  it('reads the value and label properties named by the source', () => {
    const body = [
      { code: 'PRD-A', name: 'Product A' },
      { code: 'PRD-B', name: 'Product B' },
    ];

    expect(toOptions(body, products)).toEqual([
      { value: 'PRD-A', label: 'Product A' },
      { value: 'PRD-B', label: 'Product B' },
    ]);
  });

  it('turns numeric values and labels into strings', () => {
    expect(toOptions([{ code: 7, name: 2026 }], products)).toEqual([{ value: '7', label: '2026' }]);
  });

  it('drops items without a usable value or label', () => {
    const body = [
      { code: 'PRD-A', name: 'Product A' },
      { code: null, name: 'No code' },
      { name: 'Missing code' },
      { code: 'PRD-X', name: { nested: true } },
      { code: Number.NaN, name: 'Not a number' },
      'not an object',
      null,
    ];

    expect(toOptions(body, products)).toEqual([{ value: 'PRD-A', label: 'Product A' }]);
  });

  it('returns an empty list for an empty array', () => {
    expect(toOptions([], products)).toEqual([]);
  });

  it.each([{}, null, undefined, 'text', { items: [] }])('throws when the body is not an array (%j)', (body) => {
    expect(() => toOptions(body, products)).toThrow('/api/products did not return a list');
  });
});
