import { FormField } from '../FormField';
import type { DateField } from '../types';
import { resolveDate } from '../values';
import type { FieldProps } from './types';

export function DateInput({ field, value, error, onChange }: FieldProps<DateField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="date"
          name={field.name}
          required={field.required}
          // Greys out days outside the limits in the date picker; the form still checks them on submit.
          min={field.min === undefined ? undefined : resolveDate(field.min)}
          max={field.max === undefined ? undefined : resolveDate(field.max)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  );
}
