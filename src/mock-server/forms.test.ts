import { describe, expect, it } from 'vitest';
import { applyOverride, findForm, type FormSpec } from './forms';

const base: FormSpec = {
  id: 'f',
  title: 'F',
  submit: { method: 'POST', url: '/api/f', errorFormat: 'errors-array' },
  fields: [
    { name: 'a', type: 'text', label: 'A' },
    { name: 'b', type: 'number', label: 'B', default: 1 },
  ],
};

describe('applyOverride', () => {
  it('appends added fields after the base fields', () => {
    const form = applyOverride(base, { add: [{ name: 'c', type: 'text', label: 'C' }] });
    expect(form.fields.map((f) => f.name)).toEqual(['a', 'b', 'c']);
  });

  it('replaces the changed properties and keeps the others', () => {
    const form = applyOverride(base, { change: { b: { default: 5, label: 'Bee' } } });
    expect(form.fields[1]).toEqual({ name: 'b', type: 'number', label: 'Bee', default: 5 });
  });

  it('never changes a field name or type', () => {
    const form = applyOverride(base, { change: { b: { name: 'x', type: 'date' } } });
    expect(form.fields[1]).toMatchObject({ name: 'b', type: 'number' });
  });

  it('returns the base unchanged for an empty override', () => {
    expect(applyOverride(base, {})).toEqual(base);
  });

  it('does not modify its inputs', () => {
    const override = { add: [{ name: 'c', type: 'text' }], change: { a: { label: 'Changed' } } };
    const before = structuredClone({ base, override });

    const form = applyOverride(base, override);
    form.fields[2].label = 'mutated';

    expect({ base, override }).toEqual(before);
  });

  it('throws when changing a field that does not exist', () => {
    expect(() => applyOverride(base, { change: { nope: { label: 'X' } } })).toThrow('unknown field "nope"');
  });

  it('throws when adding a field that already exists', () => {
    expect(() => applyOverride(base, { add: [{ name: 'a', type: 'text' }] })).toThrow('existing field "a"');
  });
});

describe('findForm', () => {
  it('returns undefined for an unknown form', () => {
    expect(findForm('nope', null)).toBeUndefined();
  });

  it('returns a copy, so callers can not change the stored definition', () => {
    const first = findForm('production-order', null);
    first?.fields.pop();
    expect(findForm('production-order', null)?.fields).toHaveLength(3);
  });
});
