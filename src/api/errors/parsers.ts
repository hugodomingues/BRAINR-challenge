import {ErrorFormat, ErrorsArrayBody, FieldErrorsMapBody, SubmitError} from "./types";

type ErrorParser = (status: number, body: unknown) => SubmitError;

const GENERIC_ERROR = 'Something went wrong. Please try again.';
const GENERIC_VALIDATION = 'Some fields are invalid.';
const GENERIC_CONFLICT = 'This record conflicts with an existing one.';

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isErrorsArrayEntry(value: unknown): value is ErrorsArrayBody['errors'][number] {
    return (
        isObject(value) &&
        (typeof value.field === 'string' || value.field === null) &&
        typeof value.code === 'string' &&
        typeof value.message === 'string'
    );
}

function readErrorsArray(body: unknown): ErrorsArrayBody['errors'] {
    return isObject(body) && Array.isArray(body.errors) ? body.errors.filter(isErrorsArrayEntry) : [];
}

function readFieldErrorsMap(body: unknown): FieldErrorsMapBody {
    if (!isObject(body)) return { message: '' };
    const message = typeof body.message === 'string' ? body.message : '';
    const fieldErrors: Record<string, string> = {};
    if (isObject(body.fieldErrors)) {
        for (const [field, text] of Object.entries(body.fieldErrors)) {
            if (typeof text === 'string') fieldErrors[field] = text;
        }
    }
    return { message, fieldErrors };
}

function validation(fieldErrors: Record<string, string>, formErrors: string[]): SubmitError {
    // Never return an empty validation error: the user must see *something*.
    const nothingToShow = Object.keys(fieldErrors).length === 0 && formErrors.length === 0;
    return { kind: 'validation', fieldErrors, formErrors: nothingToShow ? [GENERIC_VALIDATION] : formErrors };
}

/** POST /api/production-orders: 422 / 409 with { errors: [{ field, code, message }] }. */
export const parseErrorsArray: ErrorParser = (status, body) => {
    const errors = readErrorsArray(body);

    if (status === 409) {
        const message = errors.map((e) => e.message).join(' ');
        return { kind: 'conflict', message: message || GENERIC_CONFLICT };
    }

    if (status === 400 || status === 422) {
        const fieldErrors: Record<string, string> = {};
        const formErrors: string[] = [];
        for (const error of errors) {
            if (error.field === null) formErrors.push(error.message);
            else fieldErrors[error.field] ??= error.message; // keep the first message per field
        }
        return validation(fieldErrors, formErrors);
    }

    return { kind: 'unexpected', message: GENERIC_ERROR };
};

/** POST /api/quality-inspections: 400 with { message, fieldErrors }, 409 with { message }. */
export const parseFieldErrorsMap: ErrorParser = (status, body) => {
    const { message, fieldErrors = {} } = readFieldErrorsMap(body);

    if (status === 409) {
        return { kind: 'conflict', message: message || GENERIC_CONFLICT };
    }

    if (status === 400 || status === 422) {
        // Without field errors, the top-level message is the only useful information.
        const hasFieldErrors = Object.keys(fieldErrors).length > 0;
        return validation(fieldErrors, !hasFieldErrors && message ? [message] : []);
    }

    return { kind: 'unexpected', message: GENERIC_ERROR };
};

const parsers: Record<ErrorFormat, ErrorParser> = {
    'errors-array': parseErrorsArray,
    'field-errors-map': parseFieldErrorsMap,
};

/** Entry point: turns any error response into the single shape the UI uses. */
export function toSubmitError(format: ErrorFormat, status: number, body: unknown): SubmitError {
    return parsers[format](status, body);
}