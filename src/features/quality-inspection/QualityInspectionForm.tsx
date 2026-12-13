import { SchemaForm } from '../../forms/SchemaForm';
import { qualityInspectionDefinition } from './definition';

export function QualityInspectionForm() {
  return <SchemaForm definition={qualityInspectionDefinition} />;
}
