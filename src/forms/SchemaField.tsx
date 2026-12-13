import { DateInput } from './fields/DateInput';
import { NumberInput } from './fields/NumberInput';
import { SelectInput } from './fields/SelectInput';
import { TextInput } from './fields/TextInput';
import type { FieldProps } from './fields/types';

/**
 * Renders the component for a field's type.
 * A plain switch for now: plan step 4 replaces it with a registry, so new types need no change here.
 */
export function SchemaField(props: FieldProps) {
  const { field } = props;
  switch (field.type) {
    case 'text':
      return <TextInput {...props} field={field} />;
    case 'number':
      return <NumberInput {...props} field={field} />;
    case 'date':
      return <DateInput {...props} field={field} />;
    case 'select':
      return <SelectInput {...props} field={field} />;
  }
}
