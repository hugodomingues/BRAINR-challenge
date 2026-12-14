import { FormField } from '../FormField';
import { defined, optionalBoolean, optionalNumber } from '../json';
import type { FieldType } from '../registry';
import type { CommonField } from '../types';
import type { FieldProps } from './types';

/** Sent to the backend as a number, not as the text typed in the input. */
export type NumberField = CommonField & {
  type: 'number';
  default?: number;
  min?: number;
  max?: number;
  /** Only whole numbers are accepted. */
  integer?: boolean;
};

export function NumberInput({ field, value, error, onChange }: FieldProps<NumberField>) {
  return (
    <FormField label={field.label} error={error}>
      {(control) => (
        <input
          {...control}
          type="number"
          name={field.name}
          required={field.required}
          // Only hints for the browser's spinner: `validate` below checks the limits.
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

export const numberFieldType: FieldType<NumberField> = {
  type: 'number',
  component: NumberInput,
  parse: (json, common, path) =>
    defined({
      ...common,
      type: 'number',
      default: optionalNumber(json.default, `${path}.default`),
      min: optionalNumber(json.min, `${path}.min`),
      max: optionalNumber(json.max, `${path}.max`),
      integer: optionalBoolean(json.integer, `${path}.integer`),
    }),
  // A numeric default of 0 must stay '0', so the generic "string default" rule doesn't fit.
  initialValue: (field) => (field.default === undefined ? '' : String(field.default)),
  validate: (field, raw) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return `${field.label} must be a number`;
    if (field.integer && !Number.isInteger(value)) return `${field.label} must be a whole number`;
    if (field.min !== undefined && value < field.min) return `${field.label} must be at least ${field.min}`;
    if (field.max !== undefined && value > field.max) return `${field.label} must be at most ${field.max}`;
    return undefined;
  },
  toPayload: (_field, raw) => Number(raw),
};
