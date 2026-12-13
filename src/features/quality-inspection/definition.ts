import { TODAY, type FormDefinition } from '../../forms/types';

// Kept in the frontend until the backend serves form definitions (plan step 3).
// Business limits (no inspection dates in the future) are left to the backend, which owns them.
export const qualityInspectionDefinition: FormDefinition = {
  id: 'quality-inspection',
  title: 'Quality Inspection',
  submit: { method: 'POST', url: '/api/quality-inspections', errorFormat: 'field-errors-map' },
  fields: [
    {
      name: 'productCode',
      type: 'select',
      label: 'Product',
      required: true,
      default: 'PRD-B',
      options: { source: '/api/products', value: 'code', label: 'name' },
    },
    {
      name: 'result',
      type: 'select',
      label: 'Result',
      required: true,
      default: 'APPROVED',
      options: [
        { value: 'APPROVED', label: 'Approved' },
        { value: 'REJECTED', label: 'Rejected' },
      ],
    },
    { name: 'inspectionDate', type: 'date', label: 'Inspection date', required: true, default: TODAY },
  ],
};
