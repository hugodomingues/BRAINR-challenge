import { SchemaForm } from '../../forms/SchemaForm';
import { productionOrderDefinition } from './definition';

export function ProductionOrderForm() {
  return <SchemaForm definition={productionOrderDefinition} />;
}
