import { FormField } from '../FormField';
import type { TextField } from '../types';
import type { FieldProps } from './types';

export function TextInput({ field, value, error, onChange }: FieldProps<TextField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="text"
          name={field.name}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  );
}
