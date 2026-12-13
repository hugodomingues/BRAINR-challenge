import { FormField } from '../FormField';
import type { SelectField } from '../types';
import { useOptions } from '../useOptions';
import type { FieldProps } from './types';

export function SelectInput({ field, value, error, onChange }: FieldProps<SelectField>) {
  const options = useOptions(field.options);
  const loading = options.status === 'loading';
  // A submit error is more useful than "could not load", so it wins when there are both.
  const message = error ?? (options.status === 'failed' ? options.message : undefined);

  return (
    <FormField label={field.label} error={message}>
      {(control) => (
        <select
          {...control}
          name={field.name}
          required={field.required}
          disabled={options.status !== 'ready'}
          aria-busy={loading}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {/* While loading, keep the current value selected so the form's value and the DOM agree. */}
          {loading && <option value={value}>Loading…</option>}
          {options.status === 'ready' && value === '' && <option value="">Select…</option>}
          {options.status === 'ready' &&
            options.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
        </select>
      )}
    </FormField>
  );
}
