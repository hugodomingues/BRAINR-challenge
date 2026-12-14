import { isIsoDate } from '../../shared/dates';
import { FormField } from '../FormField';
import { defined, optionalDate } from '../json';
import type { FieldType } from '../registry';
import { resolveDate } from '../today';
import { TODAY, type CommonField, type DateValue } from '../types';
import type { FieldProps } from './types';

export type DateField = CommonField & {
  type: 'date';
  default?: DateValue;
  min?: DateValue;
  max?: DateValue;
};

export function DateInput({ field, value, error, onChange }: FieldProps<DateField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="date"
          name={field.name}
          required={field.required}
          // Greys out days outside the limits in the date picker; `validate` below still checks them.
          min={field.min === undefined ? undefined : resolveDate(field.min)}
          max={field.max === undefined ? undefined : resolveDate(field.max)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  );
}

export const dateFieldType: FieldType<DateField> = {
  type: 'date',
  component: DateInput,
  parse: (json, common, path) =>
    defined({
      ...common,
      type: 'date',
      default: optionalDate(json.default, `${path}.default`),
      min: optionalDate(json.min, `${path}.min`),
      max: optionalDate(json.max, `${path}.max`),
    }),
  initialValue: (field, today) => (field.default === undefined ? '' : resolveDate(field.default, today)),
  validate: (field, value, today) => {
    if (!isIsoDate(value)) return `${field.label} must be a valid date`;
    if (field.min !== undefined && value < resolveDate(field.min, today)) {
      return field.min === TODAY ? `${field.label} cannot be in the past` : `${field.label} cannot be before ${field.min}`;
    }
    if (field.max !== undefined && value > resolveDate(field.max, today)) {
      return field.max === TODAY ? `${field.label} cannot be in the future` : `${field.label} cannot be after ${field.max}`;
    }
    return undefined;
  },
};
