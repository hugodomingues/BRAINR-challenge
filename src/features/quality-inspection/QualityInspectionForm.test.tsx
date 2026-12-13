import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { QualityInspectionForm } from './QualityInspectionForm';

async function save() {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
}

describe('QualityInspectionForm', () => {
  it('saves a quality inspection', async () => {
    render(<QualityInspectionForm />);

    await save();

    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('shows the server validation error next to the date field', async () => {
    render(<QualityInspectionForm />);
    const date = screen.getByLabelText('Inspection date');

    fireEvent.change(date, { target: { value: '2999-01-01' } });
    await save();

    expect(await screen.findByText('Inspection date cannot be in the future.')).toBeInTheDocument();
    expect(date).toHaveAttribute('aria-invalid', 'true');
    expect(date).toHaveAccessibleDescription('Inspection date cannot be in the future.');
    // The generic "Validation failed" message adds nothing when there are field errors.
    expect(screen.queryByText('Validation failed')).not.toBeInTheDocument();
  });

  it('shows a conflict in a banner when the inspection already exists', async () => {
    render(<QualityInspectionForm />);

    await save();
    await screen.findByText('Saved');
    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent(/already has an inspection/);
  });
});
