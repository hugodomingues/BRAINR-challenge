import { FormField } from '../FormField';
import { defined, optionalString } from '../json';
import type { FieldType } from '../registry';
import type { CommonField } from '../types';
import type { FieldProps } from './types';

export type TextField = CommonField & { type: 'text'; default?: string };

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

export const textFieldType: FieldType<TextField> = {
  type: 'text',
  component: TextInput,
  parse: (json, common, path) =>
    defined({ ...common, type: 'text', default: optionalString(json.default, `${path}.default`) }),
};
