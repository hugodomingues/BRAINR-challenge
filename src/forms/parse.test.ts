import { describe, expect, it } from 'vitest';
import { parseFormDefinition, parseFormList } from './parse';

const valid = {
  id: 'f',
  title: 'F',
  submit: { method: 'POST', url: '/api/f', errorFormat: 'errors-array' },
  fields: [
    { name: 't', type: 'text', label: 'T', required: true, default: 'x' },
    { name: 'n', type: 'number', label: 'N', default: 0, min: 1, max: 10, integer: true },
    { name: 'd', type: 'date', label: 'D', default: '$today', min: '2026-01-01', max: '$today' },
    { name: 's', type: 'select', label: 'S', options: [{ value: 'a', label: 'A' }] },
    { name: 'r', type: 'select', label: 'R', options: { source: '/api/products', value: 'code', label: 'name' } },
    { name: 'g', type: 'radio', label: 'G', default: 'a', options: [{ value: 'a', label: 'A' }] },
  ],
};

function withField(field: Record<string, unknown>) {
  return { ...valid, fields: [field] };
}

describe('parseFormDefinition: definitions served by the backend', () => {
  // Contract check between frontend and backend: what the mock server sends must parse unchanged.
  it.each([
    ['/api/forms/production-order', {}],
    ['/api/forms/quality-inspection', {}],
    ['/api/forms/quality-inspection-radio', {}],
    ['/api/forms/production-order', { 'X-Tenant': 'acme' }],
  ])('accepts %s (headers %j)', async (url, headers) => {
    const body: unknown = await (await fetch(url, { headers })).json();

    expect(parseFormDefinition(body)).toEqual(body);
  });
});

describe('parseFormDefinition', () => {
  it('accepts every field type and property', () => {
    expect(parseFormDefinition(valid)).toEqual(valid);
  });

  it('drops unknown properties', () => {
    const parsed = parseFormDefinition({ ...withField({ name: 't', type: 'text', label: 'T', color: 'red' }), extra: 1 });

    expect(parsed).toEqual({ ...valid, fields: [{ name: 't', type: 'text', label: 'T' }] });
  });

  it.each([
    ['not an object', [], 'form: expected an object'],
    ['missing fields', { ...valid, fields: undefined }, 'form.fields: expected an array'],
    ['empty id', { ...valid, id: '' }, 'form.id: expected a non-empty string'],
    ['missing title', { ...valid, title: undefined }, 'form.title: expected a non-empty string'],
    ['missing submit', { ...valid, submit: undefined }, 'form.submit: expected an object'],
    ['GET as method', { ...valid, submit: { ...valid.submit, method: 'GET' } }, 'form.submit.method: expected one of POST, PUT, PATCH'],
    ['unknown error format', { ...valid, submit: { ...valid.submit, errorFormat: 'xml' } }, 'form.submit.errorFormat'],
  ])('rejects a form with %s', (_case, body, message) => {
    expect(() => parseFormDefinition(body)).toThrow(message);
  });

  it.each([
    ['a field that is not an object', 'nope', 'fields[0]: expected an object'],
    ['a missing name', { type: 'text', label: 'T' }, 'fields[0].name: expected a non-empty string'],
    ['a missing label', { name: 't', type: 'text' }, 'fields[0].label: expected a non-empty string'],
    ['a missing type', { name: 't', label: 'T' }, 'fields[0].type: expected a non-empty string'],
    ['a non-boolean required', { name: 't', type: 'text', label: 'T', required: 'yes' }, 'fields[0].required: expected a boolean'],
    ['a text default that is a number', { name: 't', type: 'text', label: 'T', default: 1 }, 'fields[0].default: expected a string'],
    ['a number default that is text', { name: 'n', type: 'number', label: 'N', default: '1' }, 'fields[0].default: expected a number'],
    ['an infinite max', { name: 'n', type: 'number', label: 'N', max: Infinity }, 'fields[0].max: expected a number'],
    ['an invalid date', { name: 'd', type: 'date', label: 'D', min: '2026-02-31' }, 'fields[0].min: expected a YYYY-MM-DD date'],
    ['a select without options', { name: 's', type: 'select', label: 'S' }, 'fields[0].options: expected an object'],
    ['an option without label', { name: 's', type: 'select', label: 'S', options: [{ value: 'a' }] }, 'fields[0].options[0].label'],
    ['a source without url', { name: 's', type: 'select', label: 'S', options: { value: 'a', label: 'b' } }, 'fields[0].options.source'],
  ])('rejects %s', (_case, field, message) => {
    expect(() => parseFormDefinition(withField(field as Record<string, unknown>))).toThrow(message);
  });

  it('keeps a field of an unknown type with its common properties only, for the fallback', () => {
    const parsed = parseFormDefinition(withField({ name: 'stars', type: 'rating', label: 'Stars', required: true, max: 5 }));

    expect(parsed.fields).toEqual([{ name: 'stars', type: 'rating', label: 'Stars', required: true }]);
  });

  it('still checks the common properties of a field of an unknown type', () => {
    expect(() => parseFormDefinition(withField({ name: 'stars', type: 'rating' }))).toThrow(
      'fields[0].label: expected a non-empty string',
    );
  });

  it('checks the options of a radio group like those of a select', () => {
    expect(() => parseFormDefinition(withField({ name: 'g', type: 'radio', label: 'G', options: [{ value: 'a' }] }))).toThrow(
      'fields[0].options[0].label',
    );
  });

  it('rejects two fields with the same name', () => {
    const body = { ...valid, fields: [valid.fields[0], { ...valid.fields[1], name: 't' }] };

    expect(() => parseFormDefinition(body)).toThrow('fields[1].name: expected a unique name, "t" is repeated');
  });
});

describe('parseFormList', () => {
  it('accepts the list served by the backend', async () => {
    const body: unknown = await (await fetch('/api/forms')).json();

    expect(parseFormList(body)).toEqual(body);
  });

  it('drops unknown properties', () => {
    expect(parseFormList([{ id: 'a', title: 'A', extra: true }])).toEqual([{ id: 'a', title: 'A' }]);
  });

  it.each([
    [{}, 'forms: expected an array'],
    [[null], 'forms[0]: expected an object'],
    [[{ id: 'a' }], 'forms[0].title: expected a non-empty string'],
  ])('rejects %j', (body, message) => {
    expect(() => parseFormList(body)).toThrow(message);
  });
});
