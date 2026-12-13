import { useState, type FormEvent } from 'react';
import type { SubmitConfig } from '../../api/http';
import { FormField } from '../../forms/FormField';
import { SubmitErrorBanner } from '../../forms/SubmitErrorBanner';
import { useSubmit } from '../../forms/useSubmit';

const PRODUCTS = [
  { code: 'PRD-A', name: 'Product A' },
  { code: 'PRD-B', name: 'Product B' },
  { code: 'PRD-C', name: 'Product C' },
];

const SUBMIT: SubmitConfig = { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' };

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function ProductionOrderForm() {
  const [product, setProduct] = useState('PRD-A');
  const [quantity, setQuantity] = useState('100');
  const [productionDate, setProductionDate] = useState(today());
  const { state, error, run, fail, clearFieldError, fieldError } = useSubmit(SUBMIT);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (quantity === '') {
      fail({ kind: 'validation', fieldErrors: { quantity: 'Quantity is required' }, formErrors: [] });
      return;
    }

    await run({ productCode: product, quantity: Number(quantity), productionDate });
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Production Order</h2>

      <FormField label="Product" error={fieldError('productCode')}>
        {(control) => (
          <select
            {...control}
            value={product}
            onChange={(e) => {
              setProduct(e.target.value);
              clearFieldError('productCode');
            }}
          >
            {PRODUCTS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField label="Quantity" error={fieldError('quantity')}>
        {(control) => (
          <input
            {...control}
            type="number"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              clearFieldError('quantity');
            }}
          />
        )}
      </FormField>

      <FormField label="Production date" error={fieldError('productionDate')}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={productionDate}
            onChange={(e) => {
              setProductionDate(e.target.value);
              clearFieldError('productionDate');
            }}
          />
        )}
      </FormField>

      <SubmitErrorBanner error={error} />

      <button type="submit" disabled={state.status === 'saving'}>
        {state.status === 'saving' ? 'Saving…' : 'Save'}
      </button>

      {state.status === 'saved' && (
        <p className="message" role="status">
          Saved
        </p>
      )}
    </form>
  );
}
