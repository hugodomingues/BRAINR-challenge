// Runs against the in-browser mock server installed by src/test/setup.ts.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { FormField } from './FormField';
import type { FieldProps } from './fields/types';
import { defined, optionalNumber } from './json';
import { parseFormDefinition } from './parse';
import { getFieldType, registerFieldType, type FieldType } from './registry';
import { SchemaForm } from './SchemaForm';
import { TODAY, type CommonField, type FormDefinition } from './types';

// ---------------------------------------------------------------------------
// A field type that exists only in this test. Everything it needs is here:
// no other file of the app is changed to support it.
// ---------------------------------------------------------------------------
type RatingField = CommonField & { type: 'rating'; max?: number };

function RatingInput({ field, value, error, onChange }: FieldProps<RatingField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="range"
          min={1}
          max={field.max ?? 5}
          value={value || '1'}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  );
}

const ratingFieldType: FieldType<RatingField> = {
  type: 'rating',
  component: RatingInput,
  parse: (json, common, path) => defined({ ...common, type: 'rating', max: optionalNumber(json.max, `${path}.max`) }),
  validate: (field, value) => (Number(value) > (field.max ?? 5) ? `${field.label} is out of range` : undefined),
  toPayload: (_field, value) => Number(value),
};

/** Production order plus one extra field; the backend ignores properties it doesn't know. */
function orderWith(extra: Record<string, unknown>): FormDefinition {
  return parseFormDefinition({
    id: 'production-order',
    title: 'Production Order',
    submit: { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' },
    fields: [
      { name: 'productCode', type: 'select', label: 'Product', default: 'PRD-A', options: [{ value: 'PRD-A', label: 'A' }] },
      { name: 'quantity', type: 'number', label: 'Quantity', default: 100 },
      { name: 'productionDate', type: 'date', label: 'Production date', default: TODAY },
      extra,
    ],
  });
}

function postedBody(spy: MockInstance<typeof fetch>): unknown {
  const call = spy.mock.calls.find(([, init]) => init?.method === 'POST');
  return call ? JSON.parse(String(call[1]?.body)) : undefined;
}

let unregister: (() => void) | undefined;

afterEach(() => {
  unregister?.();
  unregister = undefined;
  vi.restoreAllMocks();
});

describe('field registry', () => {
  it.each(['text', 'number', 'date', 'select', 'radio'])('has the built-in type %s', (type) => {
    expect(getFieldType(type)?.type).toBe(type);
  });

  it('knows nothing about other types', () => {
    expect(getFieldType('rating')).toBeUndefined();
  });

  it('refuses to register a type twice', () => {
    expect(() => registerFieldType({ ...ratingFieldType, type: 'text' } as never)).toThrow(
      'Field type "text" is already registered',
    );
  });

  it('removes a type with the function returned by registerFieldType', () => {
    const remove = registerFieldType(ratingFieldType);
    expect(getFieldType('rating')).toBeDefined();

    remove();

    expect(getFieldType('rating')).toBeUndefined();
  });
});

describe('a new field type, registered from outside the form', () => {
  it('is parsed, rendered, validated and sent by the existing form code', async () => {
    unregister = registerFieldType(ratingFieldType);
    const spy = vi.spyOn(globalThis, 'fetch');
    const definition = orderWith({ name: 'stars', type: 'rating', label: 'Stars', max: 5, extra: 'dropped' });

    // Parsed by its own `parse`: known properties kept, unknown ones dropped.
    expect(definition.fields[3]).toEqual({ name: 'stars', type: 'rating', label: 'Stars', max: 5 });

    render(<SchemaForm definition={definition} />);
    fireEvent.change(screen.getByLabelText('Stars'), { target: { value: '4' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    // Converted by its own `toPayload`: a number, not the text of the input.
    expect(postedBody(spy)).toMatchObject({ stars: 4 });
  });
});

describe('a field of an unknown type', () => {
  it('shows a visible notice, and the rest of the form still works', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={orderWith({ name: 'stars', type: 'rating', label: 'Stars' })} />);

    expect(screen.getByText('Stars')).toBeInTheDocument();
    expect(screen.getByText(/type "rating"\) can't be shown in this version of the app/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    // The user could not fill it in, so nothing is sent for it.
    expect(postedBody(spy)).not.toHaveProperty('stars');
  });

  it('blocks the submit, with a message on that field, when it is required', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={orderWith({ name: 'stars', type: 'rating', label: 'Stars', required: true })} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText("Stars can't be filled in with this version of the app")).toBeInTheDocument();
    expect(postedBody(spy)).toBeUndefined();
  });
});
