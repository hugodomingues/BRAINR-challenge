// Runs against the in-browser mock server installed by src/test/setup.ts.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, FORM_LIST_ERROR } from './App';
import { FORM_LOAD_ERROR, FormScreen } from './FormScreen';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('App navigation', () => {
  it('builds one tab per form from the backend and opens the first one', async () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Forms' });
    await waitFor(() =>
      expect(within(nav).queryAllByRole('button').map((b) => b.textContent)).toEqual([
        'Production Order',
        'Quality Inspection',
        'Quality Inspection (radio)',
      ]),
    );
    expect(await screen.findByRole('heading', { name: 'Production Order' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Production Order' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens another form when its tab is clicked', async () => {
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Quality Inspection' }));

    expect(await screen.findByRole('heading', { name: 'Quality Inspection' })).toBeInTheDocument();
    expect(screen.getByLabelText('Result')).toBeInTheDocument();
    expect(screen.queryByLabelText('Quantity')).not.toBeInTheDocument();
  });

  it('starts the other form with its own values', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Production Order' });
    await userEvent.click(screen.getByRole('button', { name: 'Quality Inspection' }));
    await screen.findByRole('heading', { name: 'Quality Inspection' });

    await userEvent.click(screen.getByRole('button', { name: 'Production Order' }));

    expect(await screen.findByLabelText('Quantity')).toHaveValue(100);
  });

  it('shows the inspection with radio buttons in its own tab, and saves it', async () => {
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Quality Inspection (radio)' }));
    const result = await screen.findByRole('group', { name: 'Result' });
    await userEvent.click(within(result).getByRole('radio', { name: 'Rejected' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  // The only stub: the mock server can't make GET /api/forms fail.
  it('says so when the list of forms cannot be loaded', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(FORM_LIST_ERROR);
  });
});

describe('App for a client (?tenant=acme)', () => {
  it('shows the fields of that client and sends them', async () => {
    window.history.replaceState(null, '', '/?tenant=acme');
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<App />);

    const batch = await screen.findByLabelText('Batch number');
    expect(screen.getByLabelText('Quantity')).toHaveValue(500);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Batch number is required')).toBeInTheDocument();

    await userEvent.type(batch, 'B-42');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    const post = spy.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({ quantity: 500, batchNumber: 'B-42' });
  });

  it('keeps the base form for other clients', async () => {
    render(<App />);

    await screen.findByLabelText('Quantity');

    expect(screen.queryByLabelText('Batch number')).not.toBeInTheDocument();
  });
});

describe('FormScreen', () => {
  it('shows a loading state, then the form', async () => {
    render(<FormScreen formId="quality-inspection" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading form…');
    expect(await screen.findByRole('heading', { name: 'Quality Inspection' })).toBeInTheDocument();
  });

  it('says so when the form does not exist', async () => {
    render(<FormScreen formId="nope" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(FORM_LOAD_ERROR);
  });

  // Stubbed: the mock server only serves valid definitions.
  it('refuses a definition that fails the runtime checks', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ id: 'x', title: 'X', fields: 'nope' }));

    render(<FormScreen formId="x" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(FORM_LOAD_ERROR);
  });
});
