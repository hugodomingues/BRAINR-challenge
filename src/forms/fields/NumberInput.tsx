import { FormField } from '../FormField';
import type { NumberField } from '../types';
import type { FieldProps } from './types';

export function NumberInput({ field, value, error, onChange }: FieldProps<NumberField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="number"
          name={field.name}
          required={field.required}
          // Only hints for the browser's spinner: the form checks the limits itself (see validation.ts).
          min={field.min}
          max={field.max}
          step={field.integer ? 1 : 'any'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  );
}
