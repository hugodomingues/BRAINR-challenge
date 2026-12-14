// Runs against the in-browser mock server installed by src/test/setup.ts.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { todayIso } from '../shared/dates';
import { SchemaForm } from './SchemaForm';
import type { NumberField } from './fields/NumberInput';
import type { SelectField } from './fields/SelectInput';
import { TODAY, type FormDefinition } from './types';
import { OPTIONS_ERROR } from './useOptions';

const productField: SelectField = {
  name: 'productCode',
  type: 'select',
  label: 'Product',
  required: true,
  default: 'PRD-A',
  options: { source: '/api/products', value: 'code', label: 'name' },
};

/** Production order, with only the checks given in `quantity`, so tests can reach the server's own rules. */
function productionOrder(quantity: Partial<NumberField> = {}): FormDefinition {
  return {
    id: 'production-order',
    title: 'Production Order',
    submit: { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' },
    fields: [
      productField,
      { name: 'quantity', type: 'number', label: 'Quantity', required: true, default: 100, ...quantity },
      { name: 'productionDate', type: 'date', label: 'Production date', required: true, default: TODAY },
    ],
  };
}

async function save() {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
}

function postedBodies(spy: MockInstance<typeof fetch>): unknown[] {
  return spy.mock.calls
    .filter(([, init]) => init?.method === 'POST')
    .map(([, init]) => JSON.parse(String(init?.body)));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SchemaForm: rendering', () => {
  it('shows the title and one labelled control per field, with its default', async () => {
    render(<SchemaForm definition={productionOrder()} />);

    expect(screen.getByRole('heading', { name: 'Production Order' })).toBeInTheDocument();
    expect(screen.getByLabelText('Quantity')).toHaveValue(100);
    expect(screen.getByLabelText('Production date')).toHaveValue(todayIso());
    await waitFor(() => expect(screen.getByLabelText('Product')).toHaveValue('PRD-A'));
  });

  it('loads select options from their endpoint', async () => {
    render(<SchemaForm definition={productionOrder()} />);
    const product = screen.getByLabelText('Product');

    expect(product).toBeDisabled();
    await waitFor(() => expect(product).toBeEnabled());
    expect(within(product).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Product A',
      'Product B',
      'Product C',
    ]);
  });

  it('shows a placeholder when a select has no default', async () => {
    const definition = productionOrder();
    definition.fields[0] = { ...productField, default: undefined };
    render(<SchemaForm definition={definition} />);

    await waitFor(() => expect(screen.getByLabelText('Product')).toHaveDisplayValue('Select…'));
  });

  it('says so under the field when the options cannot be loaded', async () => {
    const definition = productionOrder();
    definition.fields[0] = { ...productField, options: { source: '/api/nowhere', value: 'code', label: 'name' } };
    render(<SchemaForm definition={definition} />);

    expect(await screen.findByText(OPTIONS_ERROR)).toBeInTheDocument();
    expect(screen.getByLabelText('Product')).toBeDisabled();
  });

  it('renders text fields', async () => {
    const definition = productionOrder();
    definition.fields.push({ name: 'notes', type: 'text', label: 'Notes' });
    render(<SchemaForm definition={definition} />);

    await userEvent.type(screen.getByLabelText('Notes'), 'Urgent');

    expect(screen.getByLabelText('Notes')).toHaveValue('Urgent');
  });
});

describe('SchemaForm: submitting', () => {
  it('sends the values converted by type and shows Saved', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={productionOrder()} />);

    await save();

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(postedBodies(spy)).toEqual([{ productCode: 'PRD-A', quantity: 100, productionDate: todayIso() }]);
  });

  it('sends the option the user picked', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={productionOrder()} />);
    await waitFor(() => expect(screen.getByLabelText('Product')).toBeEnabled());

    await userEvent.selectOptions(screen.getByLabelText('Product'), 'Product C');
    await save();

    await screen.findByText('Saved');
    expect(postedBodies(spy)).toEqual([expect.objectContaining({ productCode: 'PRD-C' })]);
  });

  it('blocks the request and shows the browser checks when values are invalid', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={productionOrder({ max: 5000, integer: true })} />);
    const quantity = screen.getByLabelText('Quantity');

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '9999');
    await save();

    expect(screen.getByText('Quantity must be at most 5000')).toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'true');
    expect(postedBodies(spy)).toEqual([]);
  });

  it('shows required fields as errors', async () => {
    render(<SchemaForm definition={productionOrder()} />);

    await userEvent.clear(screen.getByLabelText('Quantity'));
    fireEvent.change(screen.getByLabelText('Production date'), { target: { value: '' } });
    await save();

    expect(screen.getByText('Quantity is required')).toBeInTheDocument();
    expect(screen.getByText('Production date is required')).toBeInTheDocument();
  });

  it('shows the server validation errors next to each field', async () => {
    // No max in the definition: only the server knows the plant capacity here.
    render(<SchemaForm definition={productionOrder()} />);
    const quantity = screen.getByLabelText('Quantity');

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '9999');
    await save();

    expect(await screen.findByText('Quantity exceeds the plant capacity (5000).')).toBeInTheDocument();
    expect(quantity).toHaveAccessibleDescription('Quantity exceeds the plant capacity (5000).');
  });

  it('clears a field error when that field is edited, and keeps the others', async () => {
    render(<SchemaForm definition={productionOrder()} />);

    await userEvent.clear(screen.getByLabelText('Quantity'));
    fireEvent.change(screen.getByLabelText('Production date'), { target: { value: '' } });
    await save();
    await userEvent.type(screen.getByLabelText('Quantity'), '5');

    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(screen.getByText('Production date is required')).toBeInTheDocument();
  });

  it('shows a conflict in a banner', async () => {
    render(<SchemaForm definition={productionOrder()} />);

    await save();
    await screen.findByText('Saved');
    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists for this product/);
  });

  it('uses the error format named in the definition', async () => {
    const inspection: FormDefinition = {
      id: 'quality-inspection',
      title: 'Quality Inspection',
      submit: { method: 'POST', url: '/api/quality-inspections', errorFormat: 'field-errors-map' },
      fields: [
        { ...productField, default: 'PRD-B' },
        {
          name: 'result',
          type: 'select',
          label: 'Result',
          default: 'APPROVED',
          options: [
            { value: 'APPROVED', label: 'Approved' },
            { value: 'REJECTED', label: 'Rejected' },
          ],
        },
        { name: 'inspectionDate', type: 'date', label: 'Inspection date', default: TODAY },
      ],
    };
    render(<SchemaForm definition={inspection} />);

    fireEvent.change(screen.getByLabelText('Inspection date'), { target: { value: '2999-01-01' } });
    await save();

    expect(await screen.findByText('Inspection date cannot be in the future.')).toBeInTheDocument();
  });

  it('disables Save while saving', async () => {
    render(<SchemaForm definition={productionOrder()} />);

    // fireEvent, unlike userEvent, returns before the request finishes, so the saving state is visible.
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    await screen.findByText('Saved');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});
