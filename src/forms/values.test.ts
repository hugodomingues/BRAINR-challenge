import { describe, expect, it } from 'vitest';
import { TODAY, type FieldDefinition } from './types';
import { resolveDate } from './today';
import { initialValues, toPayload } from './values';

const today = '2026-12-13';

const fields: FieldDefinition[] = [
  { name: 'notes', type: 'text', label: 'Notes' },
  { name: 'quantity', type: 'number', label: 'Quantity' },
  { name: 'productionDate', type: 'date', label: 'Production date' },
  { name: 'productCode', type: 'select', label: 'Product', options: { source: '/api/products', value: 'code', label: 'name' } },
];

describe('resolveDate', () => {
  it('turns TODAY into the given date', () => {
    expect(resolveDate(TODAY, today)).toBe('2026-12-13');
  });

  it('returns any other date unchanged', () => {
    expect(resolveDate('2000-01-01', today)).toBe('2000-01-01');
  });
});

describe('initialValues', () => {
  it('starts every field empty when there are no defaults', () => {
    expect(initialValues(fields, today)).toEqual({ notes: '', quantity: '', productionDate: '', productCode: '' });
  });

  it('uses each default, as a string', () => {
    const withDefaults: FieldDefinition[] = [
      { name: 'notes', type: 'text', label: 'Notes', default: 'None' },
      { name: 'quantity', type: 'number', label: 'Quantity', default: 100 },
      { name: 'productionDate', type: 'date', label: 'Production date', default: '2027-01-01' },
      { name: 'productCode', type: 'select', label: 'Product', default: 'PRD-A', options: [] },
    ];

    expect(initialValues(withDefaults, today)).toEqual({
      notes: 'None',
      quantity: '100',
      productionDate: '2027-01-01',
      productCode: 'PRD-A',
    });
  });

  it('keeps a numeric default of 0', () => {
    const zero: FieldDefinition[] = [{ name: 'quantity', type: 'number', label: 'Quantity', default: 0 }];

    expect(initialValues(zero, today)).toEqual({ quantity: '0' });
  });

  it('resolves a TODAY default to the given date', () => {
    const date: FieldDefinition[] = [{ name: 'inspectionDate', type: 'date', label: 'Inspection date', default: TODAY }];

    expect(initialValues(date, today)).toEqual({ inspectionDate: '2026-12-13' });
  });
});

describe('toPayload', () => {
  it('converts each value by type: numbers as numbers, the rest as strings', () => {
    const values = { notes: 'Hello', quantity: '100', productionDate: '2026-12-13', productCode: 'PRD-A' };

    expect(toPayload(fields, values)).toEqual({
      notes: 'Hello',
      quantity: 100,
      productionDate: '2026-12-13',
      productCode: 'PRD-A',
    });
  });

  it('keeps decimals so the backend can reject them', () => {
    expect(toPayload(fields, { quantity: '1.5' })).toMatchObject({ quantity: 1.5 });
  });

  it('sends empty and blank fields as null, including numbers', () => {
    const values = { notes: '   ', quantity: '', productionDate: '', productCode: '' };

    expect(toPayload(fields, values)).toEqual({ notes: null, quantity: null, productionDate: null, productCode: null });
  });

  it('sends a missing value as null', () => {
    expect(toPayload(fields, {})).toEqual({ notes: null, quantity: null, productionDate: null, productCode: null });
  });

  it('drops values that belong to no field', () => {
    const values = { quantity: '5', somethingElse: 'x' };

    expect(toPayload(fields, values)).not.toHaveProperty('somethingElse');
  });
});

describe('fields of an unknown type', () => {
  const unknown: FieldDefinition[] = [
    { name: 'quantity', type: 'number', label: 'Quantity', default: 5 },
    { name: 'stars', type: 'rating', label: 'Stars', default: 3 },
  ];

  it('start empty unless their default is a string', () => {
    expect(initialValues(unknown, today)).toEqual({ quantity: '5', stars: '' });
  });

  it('are left out of the payload, because the user could not fill them in', () => {
    expect(toPayload(unknown, { quantity: '5', stars: '4' })).toEqual({ quantity: 5 });
  });
});
