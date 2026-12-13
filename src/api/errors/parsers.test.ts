import { describe, expect, it } from 'vitest';
import { parseErrorsArray, parseFieldErrorsMap, toSubmitError } from './parsers';

const GENERIC_ERROR = 'Something went wrong. Please try again.';
const GENERIC_VALIDATION = 'Some fields are invalid.';
const GENERIC_CONFLICT = 'This record conflicts with an existing one.';

describe('parseErrorsArray (POST /api/production-orders)', () => {
  it('maps a 422 with field errors', () => {
    const body = {
      errors: [
        { field: 'quantity', code: 'MAX_CAPACITY', message: 'Quantity exceeds the plant capacity (5000).' },
        { field: 'productionDate', code: 'DATE_IN_PAST', message: 'Production date cannot be in the past.' },
      ],
    };

    expect(parseErrorsArray(422, body)).toEqual({
      kind: 'validation',
      fieldErrors: {
        quantity: 'Quantity exceeds the plant capacity (5000).',
        productionDate: 'Production date cannot be in the past.',
      },
      formErrors: [],
    });
  });

  it('puts errors without a field into formErrors', () => {
    const body = { errors: [{ field: null, code: 'SOMETHING', message: 'General problem.' }] };

    expect(parseErrorsArray(422, body)).toEqual({
      kind: 'validation',
      fieldErrors: {},
      formErrors: ['General problem.'],
    });
  });

  it('keeps the first message when a field has several errors', () => {
    const body = {
      errors: [
        { field: 'quantity', code: 'A', message: 'First.' },
        { field: 'quantity', code: 'B', message: 'Second.' },
      ],
    };

    expect(parseErrorsArray(422, body)).toEqual({
      kind: 'validation',
      fieldErrors: { quantity: 'First.' },
      formErrors: [],
    });
  });

  it('maps a 409 to a conflict with the backend message', () => {
    const body = {
      errors: [
        {
          field: null,
          code: 'DUPLICATE_ORDER',
          message: 'Production order PO-00001 already exists for this product on 2026-12-11.',
        },
      ],
    };

    expect(parseErrorsArray(409, body)).toEqual({
      kind: 'conflict',
      message: 'Production order PO-00001 already exists for this product on 2026-12-11.',
    });
  });

  it('uses a generic message for a 409 without errors', () => {
    expect(parseErrorsArray(409, {})).toEqual({ kind: 'conflict', message: GENERIC_CONFLICT });
  });

  it.each([undefined, null, {}, { errors: 'nope' }, 'text'])('falls back to a generic validation error for body %j', (body) => {
    expect(parseErrorsArray(422, body)).toEqual({
      kind: 'validation',
      fieldErrors: {},
      formErrors: [GENERIC_VALIDATION],
    });
  });

  it('drops malformed entries and keeps the valid ones', () => {
    const body = {
      errors: [
        { field: 'quantity', code: 'MAX_CAPACITY', message: 'Too many.' },
        { field: 'quantity', message: 'No code.' },
        { field: 42, code: 'X', message: 'Field is a number.' },
        'not an object',
        null,
      ],
    };

    expect(parseErrorsArray(422, body)).toEqual({
      kind: 'validation',
      fieldErrors: { quantity: 'Too many.' },
      formErrors: [],
    });
  });
});

describe('parseFieldErrorsMap (POST /api/quality-inspections)', () => {
  it('maps a 400 with fieldErrors and hides the generic top-level message', () => {
    const body = {
      message: 'Validation failed',
      fieldErrors: { inspectionDate: 'Inspection date cannot be in the future.' },
    };

    expect(parseFieldErrorsMap(400, body)).toEqual({
      kind: 'validation',
      fieldErrors: { inspectionDate: 'Inspection date cannot be in the future.' },
      formErrors: [],
    });
  });

  it('uses the top-level message when there are no fieldErrors', () => {
    expect(parseFieldErrorsMap(400, { message: 'Validation failed' })).toEqual({
      kind: 'validation',
      fieldErrors: {},
      formErrors: ['Validation failed'],
    });
  });

  it('maps a 409 to a conflict with the backend message', () => {
    const body = { message: 'Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11.' };

    expect(parseFieldErrorsMap(409, body)).toEqual({
      kind: 'conflict',
      message: 'Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11.',
    });
  });

  it('uses a generic message for a 409 without a message', () => {
    expect(parseFieldErrorsMap(409, undefined)).toEqual({ kind: 'conflict', message: GENERIC_CONFLICT });
  });

  it.each([undefined, null, {}, 'text'])('falls back to a generic validation error for body %j', (body) => {
    expect(parseFieldErrorsMap(400, body)).toEqual({
      kind: 'validation',
      fieldErrors: {},
      formErrors: [GENERIC_VALIDATION],
    });
  });

  it('drops field errors whose message is not a string', () => {
    const body = { message: 'Validation failed', fieldErrors: { result: 'Bad result.', inspectionDate: 123 } };

    expect(parseFieldErrorsMap(400, body)).toEqual({
      kind: 'validation',
      fieldErrors: { result: 'Bad result.' },
      formErrors: [],
    });
  });
});

describe.each([
  ['parseErrorsArray', parseErrorsArray],
  ['parseFieldErrorsMap', parseFieldErrorsMap],
])('%s with other statuses', (_name, parse) => {
  it.each([
    [404, { message: 'No route for POST /api/nowhere' }],
    [500, { message: 'Internal server error' }],
    [503, undefined],
  ])('maps %i to unexpected without showing the server text', (status, body) => {
    expect(parse(status, body)).toEqual({ kind: 'unexpected', message: GENERIC_ERROR });
  });
});

describe('toSubmitError', () => {
  it('uses the errors-array parser', () => {
    const body = { errors: [{ field: 'quantity', code: 'MAX_CAPACITY', message: 'Too many.' }] };

    expect(toSubmitError('errors-array', 422, body)).toEqual(parseErrorsArray(422, body));
  });

  it('uses the field-errors-map parser', () => {
    const body = { message: 'Validation failed', fieldErrors: { result: 'Bad result.' } };

    expect(toSubmitError('field-errors-map', 400, body)).toEqual(parseFieldErrorsMap(400, body));
  });
});
