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

const SUBMIT: SubmitConfig = { method: 'POST', url: '/api/quality-inspections', errorFormat: 'field-errors-map' };

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function QualityInspectionForm() {
  const [product, setProduct] = useState('PRD-B');
  const [result, setResult] = useState('APPROVED');
  const [inspectionDate, setInspectionDate] = useState(today());
  const { state, error, run, clearFieldError, fieldError } = useSubmit(SUBMIT);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await run({ productCode: product, result, inspectionDate });
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Quality Inspection</h2>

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

      <FormField label="Result" error={fieldError('result')}>
        {(control) => (
          <select
            {...control}
            value={result}
            onChange={(e) => {
              setResult(e.target.value);
              clearFieldError('result');
            }}
          >
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </FormField>

      <FormField label="Inspection date" error={fieldError('inspectionDate')}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={inspectionDate}
            onChange={(e) => {
              setInspectionDate(e.target.value);
              clearFieldError('inspectionDate');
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
