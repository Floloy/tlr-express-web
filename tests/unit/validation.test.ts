import { describe, expect, it } from 'vitest';

import {
  escapeHtml,
  isHoneypotTripped,
  isValidDocNumber,
  isValidEmail,
  isValidPhone,
  normalizeMultiline,
  normalizeText,
  validateQuote,
} from '../../shared/validation';

const validQuote = {
  docType: 'RUC',
  docNumber: '20481890919',
  name: 'Transportes Los Reyes',
  phone: '+51 987 654 321',
  email: 'Compras@Example.PE',
  origin: 'Lima',
  destination: 'Trujillo',
  merchandise: 'Cajas paletizadas de carga general',
  weight: '2 toneladas',
  dimensions: '60 x 40 x 40 cm',
  notes: 'Recepción en sede Lima.',
  consent: true,
};

describe('primitive helpers', () => {
  it('trims, collapses whitespace and caps text length', () => {
    expect(normalizeText('  hola   mundo  ', 40)).toBe('hola mundo');
    expect(normalizeText('abcdef', 3)).toBe('abc');
    expect(normalizeText(42, 10)).toBe('');
  });

  it('keeps line breaks for multiline fields but normalizes spacing', () => {
    expect(normalizeMultiline('linea 1  \n\n\n\nlinea 2', 200)).toBe('linea 1\n\nlinea 2');
  });

  it('accepts valid emails and rejects malformed ones', () => {
    expect(isValidEmail('persona@dominio.pe')).toBe(true);
    expect(isValidEmail('persona@dominio')).toBe(false);
    expect(isValidEmail('sin-arroba.pe')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('accepts local and international phone formats only', () => {
    expect(isValidPhone('987654321')).toBe(true);
    expect(isValidPhone('+51 (987) 654-321')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('llamame')).toBe(false);
    expect(isValidPhone('1234567890123456')).toBe(false);
  });

  it('validates document numbers per document type', () => {
    expect(isValidDocNumber('12345678', 'DNI')).toBe(true);
    expect(isValidDocNumber('1234567', 'DNI')).toBe(false);
    expect(isValidDocNumber('20481890919', 'RUC')).toBe(true);
    expect(isValidDocNumber('10481890919', 'RUC')).toBe(true);
    expect(isValidDocNumber('30481890919', 'RUC')).toBe(false);
    expect(isValidDocNumber('X12345678', 'CE')).toBe(true);
    expect(isValidDocNumber('AB123456', 'PASAPORTE')).toBe(true);
  });

  it('detects a filled honeypot', () => {
    expect(isHoneypotTripped('bot')).toBe(true);
    expect(isHoneypotTripped('')).toBe(false);
    expect(isHoneypotTripped(undefined)).toBe(false);
  });
});

describe('validateQuote', () => {
  it('accepts a complete quote and normalizes the payload', () => {
    const result = validateQuote(validQuote);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.email).toBe('compras@example.pe');
    expect(result.data.phone).toBe('+51 987 654 321');
    expect(result.data.weight).toBe('2 toneladas');
    expect(result.data.dimensions).toBe('60 x 40 x 40 cm');
    expect(result.data.consent).toBe(true);
  });

  it('reports every missing required field', () => {
    const result = validateQuote({ consent: false });

    expect(result.ok).toBe(false);
    if (result.ok) return;

    for (const field of [
      'docType',
      'name',
      'phone',
      'email',
      'origin',
      'destination',
      'merchandise',
      'weight',
      'dimensions',
      'consent',
    ]) {
      expect(result.errors[field], `expected an error for ${field}`).toBeTruthy();
    }
  });

  it('rejects a RUC with an invalid prefix and missing weight or dimensions', () => {
    const result = validateQuote({
      ...validQuote,
      docNumber: '30481890919',
      weight: '',
      dimensions: '',
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.docNumber).toContain('RUC');
    expect(result.errors.weight).toBeTruthy();
    expect(result.errors.dimensions).toBeTruthy();
  });

  it('rejects submissions where the honeypot was filled', () => {
    const result = validateQuote({ ...validQuote, website: 'spam.example' });

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.website).toBeTruthy();
  });
});

describe('email safety helpers', () => {
  it('escapes HTML metacharacters', () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe(
      '&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;',
    );
  });
});
