import { describe, expect, it } from 'vitest';
import { TODAY, type FieldDefinition } from './types';
import { validate, validateField } from './validation';

const today = '2026-12-13';

describe('validateField: required', () => {
  const field: FieldDefinition = { name: 'notes', type: 'text', label: 'Notes', required: true };

  it.each(['', '   '])('rejects an empty value (%j)', (value) => {
    expect(validateField(field, value, today)).toBe('Notes is required');
  });

  it('accepts an empty value when the field is optional', () => {
    const optional: FieldDefinition = { name: 'quantity', type: 'number', label: 'Quantity', min: 1 };

    expect(validateField(optional, '', today)).toBeUndefined();
  });
});

describe('validateField: number', () => {
  const quantity: FieldDefinition = {
    name: 'quantity',
    type: 'number',
    label: 'Quantity',
    min: 1,
    max: 5000,
    integer: true,
  };

  it.each(['1', '100', '5000'])('accepts %s', (value) => {
    expect(validateField(quantity, value, today)).toBeUndefined();
  });

  it.each([
    ['abc', 'Quantity must be a number'],
    ['1.5', 'Quantity must be a whole number'],
    ['0', 'Quantity must be at least 1'],
    ['-3', 'Quantity must be at least 1'],
    ['5001', 'Quantity must be at most 5000'],
  ])('rejects %s', (value, message) => {
    expect(validateField(quantity, value, today)).toBe(message);
  });

  it('accepts decimals when integer is not set', () => {
    const weight: FieldDefinition = { name: 'weight', type: 'number', label: 'Weight' };

    expect(validateField(weight, '1.5', today)).toBeUndefined();
  });
});

describe('validateField: date', () => {
  it('rejects a value that is not a real date', () => {
    const field: FieldDefinition = { name: 'd', type: 'date', label: 'Date' };

    expect(validateField(field, '2026-02-31', today)).toBe('Date must be a valid date');
  });

  it('with min TODAY: accepts today and later, rejects the past', () => {
    const field: FieldDefinition = { name: 'productionDate', type: 'date', label: 'Production date', min: TODAY };

    expect(validateField(field, '2026-12-13', today)).toBeUndefined();
    expect(validateField(field, '2027-01-01', today)).toBeUndefined();
    expect(validateField(field, '2026-12-12', today)).toBe('Production date cannot be in the past');
  });

  it('with max TODAY: accepts today and earlier, rejects the future', () => {
    const field: FieldDefinition = { name: 'inspectionDate', type: 'date', label: 'Inspection date', max: TODAY };

    expect(validateField(field, '2026-12-13', today)).toBeUndefined();
    expect(validateField(field, '2000-01-01', today)).toBeUndefined();
    expect(validateField(field, '2026-12-14', today)).toBe('Inspection date cannot be in the future');
  });

  it('with fixed min and max dates, names the limit', () => {
    const field: FieldDefinition = { name: 'd', type: 'date', label: 'Date', min: '2026-01-01', max: '2026-12-31' };

    expect(validateField(field, '2025-12-31', today)).toBe('Date cannot be before 2026-01-01');
    expect(validateField(field, '2027-01-01', today)).toBe('Date cannot be after 2026-12-31');
    expect(validateField(field, '2026-06-15', today)).toBeUndefined();
  });
});

describe('validateField: select', () => {
  it('rejects a value outside static options', () => {
    const field: FieldDefinition = {
      name: 'result',
      type: 'select',
      label: 'Result',
      options: [
        { value: 'APPROVED', label: 'Approved' },
        { value: 'REJECTED', label: 'Rejected' },
      ],
    };

    expect(validateField(field, 'APPROVED', today)).toBeUndefined();
    expect(validateField(field, 'MAYBE', today)).toBe('Result is not a valid option');
  });

  it('leaves options loaded from an endpoint to the backend', () => {
    const field: FieldDefinition = {
      name: 'productCode',
      type: 'select',
      label: 'Product',
      options: { source: '/api/products', value: 'code', label: 'name' },
    };

    expect(validateField(field, 'ANYTHING', today)).toBeUndefined();
  });
});

describe('validate', () => {
  const fields: FieldDefinition[] = [
    { name: 'quantity', type: 'number', label: 'Quantity', required: true, max: 5000 },
    { name: 'productionDate', type: 'date', label: 'Production date', required: true, min: TODAY },
    { name: 'notes', type: 'text', label: 'Notes' },
  ];

  it('returns no errors when every field is valid', () => {
    expect(validate(fields, { quantity: '100', productionDate: '2026-12-13', notes: '' }, today)).toEqual({});
  });

  it('returns one message per invalid field, keyed by name', () => {
    expect(validate(fields, { quantity: '9999', productionDate: '2000-01-01', notes: '' }, today)).toEqual({
      quantity: 'Quantity must be at most 5000',
      productionDate: 'Production date cannot be in the past',
    });
  });

  it('treats a missing value as empty', () => {
    expect(validate(fields, {}, today)).toEqual({
      quantity: 'Quantity is required',
      productionDate: 'Production date is required',
    });
  });
});

describe('validateField: unknown type', () => {
  it('blocks the submit when the field is required', () => {
    const field: FieldDefinition = { name: 'stars', type: 'rating', label: 'Stars', required: true };

    expect(validateField(field, '', today)).toBe("Stars can't be filled in with this version of the app");
  });

  it('accepts anything when the field is optional', () => {
    const field: FieldDefinition = { name: 'stars', type: 'rating', label: 'Stars' };

    expect(validateField(field, '', today)).toBeUndefined();
  });
});
