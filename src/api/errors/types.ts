/** Raw error body of POST /api/production-orders (422 and 409). */
export interface ErrorsArrayBody {
    errors: { field: string | null; code: string; message: string }[];
}
/** Raw error body of POST /api/quality-inspections (400 and 409). */
export interface FieldErrorsMapBody {
    message: string;
    fieldErrors?: Record<string, string>;
}

export type SubmitError =
| { kind: 'validation'; fieldErrors: Record<string, string>; formErrors: string[] }
| { kind: 'conflict'; message: string }
| { kind: 'unexpected'; message: string };

export type SubmitResult<T> = { ok: true; data: T } | { ok: false; error: SubmitError };

/** Which parser to use, named in the form schema's `submit.errorFormat`. */
export type ErrorFormat = 'errors-array' | 'field-errors-map';