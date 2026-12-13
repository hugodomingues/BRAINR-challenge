import { TODAY, type FormDefinition } from '../../forms/types';

// Kept in the frontend until the backend serves form definitions (plan step 3).
// Business limits (plant capacity, dates in the past) are left to the backend, which owns them.
export const productionOrderDefinition: FormDefinition = {
  id: 'production-order',
  title: 'Production Order',
  submit: { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' },
  fields: [
    {
      name: 'productCode',
      type: 'select',
      label: 'Product',
      required: true,
      default: 'PRD-A',
      options: { source: '/api/products', value: 'code', label: 'name' },
    },
    { name: 'quantity', type: 'number', label: 'Quantity', required: true, default: 100 },
    { name: 'productionDate', type: 'date', label: 'Production date', required: true, default: TODAY },
  ],
};
