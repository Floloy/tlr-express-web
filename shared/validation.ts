/**
 * Validation shared by the browser (progressive enhancement) and the server
 * (authoritative). No dependencies: it is bundled into both runtimes.
 *
 * The server must never trust the browser result. Both call the same rules,
 * but only the server response decides whether a record is accepted.
 */

export type FieldErrors = Record<string, string>;

export type Result<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

export const LIMITS = {
  name: 120,
  doc: 12,
  phone: 20,
  email: 160,
  location: 120,
  merchandise: 500,
  notes: 1500,
} as const;

export const DOC_TYPES = ['DNI', 'RUC', 'CE', 'PASAPORTE'] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const CARGO_TYPES = [
  'Paquetería y encomiendas',
  'Mudanzas',
  'Carga paletizada',
  'Maquinaria o equipo industrial',
  'Carga consolidada',
  'Otro',
] as const;

const DOC_LABELS: Record<DocType, string> = {
  DNI: 'DNI',
  RUC: 'RUC',
  CE: 'carné de extranjería',
  PASAPORTE: 'pasaporte',
};

/* -------------------------------------------------------------------------- */
/* Primitive helpers                                                          */
/* -------------------------------------------------------------------------- */

/** Trim, collapse runs of whitespace and hard-cap the length. */
export function normalizeText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Preserve line breaks (notes, merchandise description) while capping length. */
export function normalizeMultiline(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim()
    .slice(0, max);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D+/g, '');
}

export function isValidEmail(value: string): boolean {
  if (value.length < 6 || value.length > LIMITS.email) return false;
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value);
}

/** Accepts local and international phone formats, 6 to 15 digits. */
export function isValidPhone(value: string): boolean {
  if (!/^[+()\d\s.-]+$/.test(value)) return false;
  const digits = digitsOnly(value);
  return digits.length >= 6 && digits.length <= 15;
}

export function isValidDocNumber(value: string, type: DocType): boolean {
  if (type === 'DNI') return /^\d{8}$/.test(value);
  if (type === 'RUC') return /^(10|15|16|17|20)\d{9}$/.test(value);
  if (type === 'CE') return /^[A-Za-z0-9]{9,12}$/.test(value);
  return /^[A-Za-z0-9]{6,12}$/.test(value);
}

export function isDocType(value: unknown): value is DocType {
  return typeof value === 'string' && (DOC_TYPES as readonly string[]).includes(value);
}

/** Honeypot: bots fill hidden fields, humans do not. */
export function isHoneypotTripped(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/* -------------------------------------------------------------------------- */
/* Quote request                                                              */
/* -------------------------------------------------------------------------- */

export interface QuoteInput {
  docType: DocType;
  docNumber: string;
  name: string;
  phone: string;
  email: string;
  cargoType: string;
  origin: string;
  destination: string;
  merchandise: string;
  weight: string;
  dimensions: string;
  notes: string;
  consent: true;
}

export function validateQuote(raw: Record<string, unknown>): Result<QuoteInput> {
  const errors: FieldErrors = {};

  const docType = isDocType(raw.docType) ? raw.docType : 'DNI';
  const docNumber = normalizeText(raw.docNumber, LIMITS.doc).toUpperCase();

  if (!isDocType(raw.docType)) {
    errors.docType = 'Selecciona el tipo de documento.';
  } else if (!isValidDocNumber(docNumber, docType)) {
    errors.docNumber =
      docType === 'RUC'
        ? 'El RUC debe tener 11 dígitos y empezar con 10, 15, 16, 17 o 20.'
        : docType === 'DNI'
          ? 'El DNI debe tener 8 dígitos.'
          : `Revisa el número de ${DOC_LABELS[docType]}.`;
  }

  const name = normalizeText(raw.name, LIMITS.name);
  if (name.length < 3) errors.name = 'Ingresa tu nombre completo o razón social.';

  const phone = normalizeText(raw.phone, LIMITS.phone);
  if (!isValidPhone(phone)) errors.phone = 'Ingresa un teléfono válido (6 a 15 dígitos).';

  const email = normalizeText(raw.email, LIMITS.email).toLowerCase();
  if (!isValidEmail(email)) errors.email = 'Ingresa un correo electrónico válido.';

  const cargoType = normalizeText(raw.cargoType, 80);

  const origin = normalizeText(raw.origin, LIMITS.location);
  if (origin.length < 2) errors.origin = 'Indica la ciudad o distrito de origen.';

  const destination = normalizeText(raw.destination, LIMITS.location);
  if (destination.length < 2) errors.destination = 'Indica la ciudad de destino.';

  const merchandise = normalizeMultiline(raw.merchandise, LIMITS.merchandise);
  if (merchandise.length < 3) {
    errors.merchandise = 'Describe brevemente la mercadería.';
  }

  const weight = normalizeText(raw.weight, 60);
  if (weight.length < 1) {
    errors.weight = 'Indica el peso aproximado de la carga.';
  }

  const dimensions = normalizeText(raw.dimensions, 120);
  if (dimensions.length < 2) {
    errors.dimensions = 'Indica las medidas o dimensiones del paquete.';
  }

  const notes = normalizeMultiline(raw.notes, LIMITS.notes);

  if (raw.consent !== true) {
    errors.consent = 'Debes aceptar la política de privacidad para continuar.';
  }

  if (isHoneypotTripped(raw.website)) {
    errors.website = 'Solicitud rechazada.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      docType,
      docNumber,
      name,
      phone,
      email,
      cargoType,
      origin,
      destination,
      merchandise,
      weight,
      dimensions,
      notes,
      consent: true,
    },
  };
}

/** Escape untrusted text before interpolating it into an HTML email. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
