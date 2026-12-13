import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ProductionOrderForm } from './ProductionOrderForm';

async function save() {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
}

describe('ProductionOrderForm', () => {
  it('saves a production order', async () => {
    render(<ProductionOrderForm />);

    await save();

    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('shows the server validation errors next to each field', async () => {
    render(<ProductionOrderForm />);
    const quantity = screen.getByLabelText('Quantity');
    const date = screen.getByLabelText('Production date');

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '9999');
    fireEvent.change(date, { target: { value: '2000-01-01' } });
    await save();

    expect(await screen.findByText('Quantity exceeds the plant capacity (5000).')).toBeInTheDocument();
    expect(screen.getByText('Production date cannot be in the past.')).toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'true');
    expect(quantity).toHaveAccessibleDescription('Quantity exceeds the plant capacity (5000).');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('clears a field error when that field is edited', async () => {
    render(<ProductionOrderForm />);
    const quantity = screen.getByLabelText('Quantity');

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '9999');
    await save();
    await screen.findByText('Quantity exceeds the plant capacity (5000).');

    await userEvent.type(quantity, '{Backspace}');

    expect(screen.queryByText('Quantity exceeds the plant capacity (5000).')).not.toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'false');
  });

  it('shows a conflict in a banner when the order already exists', async () => {
    render(<ProductionOrderForm />);

    await save();
    await screen.findByText('Saved');
    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists for this product/);
  });

  it('requires a quantity before sending', async () => {
    render(<ProductionOrderForm />);
    const quantity = screen.getByLabelText('Quantity');

    await userEvent.clear(quantity);
    await save();

    expect(screen.getByText('Quantity is required')).toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'true');
  });
});
