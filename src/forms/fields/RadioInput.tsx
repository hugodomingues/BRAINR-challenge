import { useId } from 'react';
import { defined, optionalString } from '../json';
import { checkOption, parseOptionList } from '../options';
import type { FieldType } from '../registry';
import type { CommonField, Option, OptionsSource } from '../types';
import { useOptions } from '../useOptions';
import type { FieldProps } from './types';

/** Same definition as a select: best for a few options that should all be visible at once. */
export type RadioField = CommonField & {
  type: 'radio';
  default?: string;
  options: Option[] | OptionsSource;
};

/**
 * A fieldset, not FormField: a radio group has one label per option, and the group's name
 * comes from its legend, which screen readers announce together with the selected option.
 */
export function RadioInput({ field, value, error, onChange }: FieldProps<RadioField>) {
  const id = useId();
  const errorId = `${id}-error`;
  const options = useOptions(field.options);
  const message = error ?? (options.status === 'failed' ? options.message : undefined);

  return (
    <fieldset className="field radio-group" aria-describedby={message ? errorId : undefined}>
      <legend>{field.label}</legend>
      {options.status === 'loading' && <span className="message">Loading…</span>}
      {options.status === 'ready' &&
        options.options.map((option) => (
          <label key={option.value} className="radio">
            <input
              type="radio"
              // Unique per form instance, so two forms on one page never share a group.
              name={`${id}-${field.name}`}
              value={option.value}
              checked={value === option.value}
              required={field.required}
              aria-invalid={Boolean(message)}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      {message && (
        <span id={errorId} className="field-error">
          {message}
        </span>
      )}
    </fieldset>
  );
}

export const radioFieldType: FieldType<RadioField> = {
  type: 'radio',
  component: RadioInput,
  parse: (json, common, path) =>
    defined({
      ...common,
      type: 'radio',
      default: optionalString(json.default, `${path}.default`),
      options: parseOptionList(json.options, `${path}.options`),
    }),
  validate: (field, value) => checkOption(field.label, field.options, value),
};
