// Form definitions served by the backend (GET /api/forms, GET /api/forms/:id).
//
// Each form has a base definition shared by every client (tenant), plus optional changes per
// client. The backend merges them, so the frontend only ever sees a finished definition and
// knows nothing about clients. Changing a label, a default or adding a field is a data change
// here, with no new frontend deployment.
//
// These types describe JSON on purpose and are not imported from the frontend:
// the backend and the frontend share a contract (docs/api.md), not code.

export interface FieldSpec {
  name: string;
  type: string;
  [property: string]: unknown;
}

export interface FormSpec {
  id: string;
  title: string;
  fields: FieldSpec[];
  submit: { method: string; url: string; errorFormat: string };
}

/** One client's changes to a base form. */
export interface FormOverride {
  /** Fields appended after the base fields. Names must be new. */
  add?: FieldSpec[];
  /** Properties to replace, per existing field name. `name` and `type` can't change. */
  change?: Record<string, Record<string, unknown>>;
}

const productOptions = { source: '/api/products', value: 'code', label: 'name' };

const productionOrder: FormSpec = {
  id: 'production-order',
  title: 'Production Order',
  submit: { method: 'POST', url: '/api/production-orders', errorFormat: 'errors-array' },
  fields: [
    { name: 'productCode', type: 'select', label: 'Product', required: true, default: 'PRD-A', options: productOptions },
    { name: 'quantity', type: 'number', label: 'Quantity', required: true, default: 100 },
    { name: 'productionDate', type: 'date', label: 'Production date', required: true, default: '$today' },
  ],
};

const qualityInspection: FormSpec = {
  id: 'quality-inspection',
  title: 'Quality Inspection',
  submit: { method: 'POST', url: '/api/quality-inspections', errorFormat: 'field-errors-map' },
  fields: [
    { name: 'productCode', type: 'select', label: 'Product', required: true, default: 'PRD-B', options: productOptions },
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
    { name: 'inspectionDate', type: 'date', label: 'Inspection date', required: true, default: '$today' },
  ],
};

/**
 * The same inspection, with Result as radio buttons: shows the `radio` field type next to the
 * original screen. Derived rather than copied, so a change to the inspection reaches both, and
 * both save through the same endpoint.
 */
const qualityInspectionRadio: FormSpec = {
  ...qualityInspection,
  id: 'quality-inspection-radio',
  title: 'Quality Inspection (radio)',
  fields: qualityInspection.fields.map((field) => (field.name === 'result' ? { ...field, type: 'radio' } : field)),
};

const BASE_FORMS: FormSpec[] = [productionOrder, qualityInspection, qualityInspectionRadio];

/** Changes per client (tenant id → form id → changes). Unknown clients get the base forms. */
const OVERRIDES: Record<string, Record<string, FormOverride>> = {
  acme: {
    'production-order': {
      add: [{ name: 'batchNumber', type: 'text', label: 'Batch number', required: true }],
      change: { quantity: { default: 500 } },
    },
  },
};

/**
 * The base form with one client's changes applied. Pure: the inputs are not modified.
 * Throws on a change that can't apply, because that is a mistake in the backend's own data.
 */
export function applyOverride(base: FormSpec, override: FormOverride): FormSpec {
  const form = structuredClone(base);
  const names = new Set(form.fields.map((field) => field.name));

  for (const [name, changes] of Object.entries(override.change ?? {})) {
    const field = form.fields.find((f) => f.name === name);
    if (!field) throw new Error(`Override changes unknown field "${name}" of form "${base.id}"`);
    const allowed = structuredClone(changes);
    delete allowed.name;
    delete allowed.type;
    Object.assign(field, allowed);
  }

  for (const field of override.add ?? []) {
    if (names.has(field.name)) throw new Error(`Override adds existing field "${field.name}" to form "${base.id}"`);
    names.add(field.name);
    form.fields.push(structuredClone(field));
  }

  return form;
}

/** The forms a client can open, for the navigation. */
export function listForms(): { id: string; title: string }[] {
  return BASE_FORMS.map(({ id, title }) => ({ id, title }));
}

/** One form as a client sees it, or undefined when the form does not exist. */
export function findForm(id: string, tenant: string | null): FormSpec | undefined {
  const base = BASE_FORMS.find((form) => form.id === id);
  if (!base) return undefined;
  const override = tenant ? OVERRIDES[tenant]?.[id] : undefined;
  return override ? applyOverride(base, override) : structuredClone(base);
}
