// Runs against the in-browser mock server installed by src/test/setup.ts.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseFormDefinition } from '../parse';
import { SchemaForm } from '../SchemaForm';
import { TODAY } from '../types';
import { OPTIONS_ERROR } from '../useOptions';

/** Quality inspection, with Result as a radio group instead of a select. */
function inspection(result: Record<string, unknown> = {}) {
  return parseFormDefinition({
    id: 'quality-inspection',
    title: 'Quality Inspection',
    submit: { method: 'POST', url: '/api/quality-inspections', errorFormat: 'field-errors-map' },
    fields: [
      { name: 'productCode', type: 'select', label: 'Product', default: 'PRD-B', options: [{ value: 'PRD-B', label: 'B' }] },
      {
        name: 'result',
        type: 'radio',
        label: 'Result',
        required: true,
        default: 'APPROVED',
        options: [
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
        ],
        ...result,
      },
      { name: 'inspectionDate', type: 'date', label: 'Inspection date', default: TODAY },
    ],
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RadioInput', () => {
  it('shows a named group with one radio per option and the default checked', () => {
    render(<SchemaForm definition={inspection()} />);

    const group = screen.getByRole('group', { name: 'Result' });
    expect(within(group).getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'APPROVED',
      'REJECTED',
    ]);
    expect(within(group).getByRole('radio', { name: 'Approved' })).toBeChecked();
  });

  it('sends the option the user picked', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<SchemaForm definition={inspection()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'Rejected' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    const post = spy.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({ result: 'REJECTED' });
  });

  it('shows a required error linked to the group, and clears it on choice', async () => {
    render(<SchemaForm definition={inspection({ default: undefined })} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const group = screen.getByRole('group', { name: 'Result' });
    expect(group).toHaveAccessibleDescription('Result is required');
    expect(screen.getByRole('radio', { name: 'Approved' })).toHaveAttribute('aria-invalid', 'true');

    await userEvent.click(screen.getByRole('radio', { name: 'Approved' }));

    expect(screen.queryByText('Result is required')).not.toBeInTheDocument();
  });

  it('loads its options from an endpoint, like a select', async () => {
    render(
      <SchemaForm
        definition={inspection({ default: 'PRD-C', options: { source: '/api/products', value: 'code', label: 'name' } })}
      />,
    );

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(await screen.findByRole('radio', { name: 'Product C' })).toBeChecked();
  });

  it('says so when the options cannot be loaded', async () => {
    render(<SchemaForm definition={inspection({ options: { source: '/api/nowhere', value: 'code', label: 'name' } })} />);

    await waitFor(() => expect(screen.getByRole('group', { name: 'Result' })).toHaveAccessibleDescription(OPTIONS_ERROR));
  });
});
