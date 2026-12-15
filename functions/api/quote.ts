/**
 * POST /api/quote
 *
 * Validates a quote request on the server (authoritative), throttles abusive
 * submissions and persists the request in D1 and/or notifies the sales inbox.
 * Returns 503 when no storage or notification channel is configured, so the
 * browser never shows a fake success state.
 */
import { escapeHtml, validateQuote } from '../../shared/validation';
import {
  checkRateLimit,
  getClientIp,
  hashIp,
  isAllowedOrigin,
  json,
  methodNotAllowed,
  readBody,
  sendNotification,
  type Env,
} from '../_lib/http';

interface PagesContext {
  request: Request;
  env: Env;
}

const RATE_LIMIT = { limit: 5, windowSeconds: 600 } as const;

function emailHtml(data: {
  name: string;
  docType: string;
  docNumber: string;
  phone: string;
  email: string;
  cargoType: string;
  origin: string;
  destination: string;
  merchandise: string;
  weight: string;
  dimensions: string;
  notes: string;
  reference: string;
}): string {
  const rows: Array<[string, string]> = [
    ['Referencia', data.reference],
    ['Nombre / razón social', data.name],
    ['Documento', `${data.docType} ${data.docNumber}`],
    ['Teléfono', data.phone],
    ['Correo', data.email],
    ...(data.cargoType ? ([['Tipo de carga', data.cargoType]] as Array<[string, string]>) : []),
    ['Origen', data.origin],
    ['Destino', data.destination],
    ['Mercadería', data.merchandise],
    ['Peso aproximado', data.weight || '—'],
    ['Medidas (dimensiones)', data.dimensions || '—'],
    ['Información adicional', data.notes || '—'],
  ];

  return `<h1>Nueva solicitud de cotización</h1><table>${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('')}</table>`;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context;

  if (request.method !== 'POST') return methodNotAllowed();

  if (!isAllowedOrigin(request, env)) {
    return json({ ok: false, error: 'Origen no permitido.' }, 403);
  }

  const ip = getClientIp(request);
  const throttle = await checkRateLimit(env, 'quote', ip, RATE_LIMIT.limit, RATE_LIMIT.windowSeconds);
  if (!throttle.allowed) {
    return json(
      {
        ok: false,
        error: 'Recibimos demasiadas solicitudes desde tu conexión. Espera unos minutos e inténtalo otra vez.',
      },
      429,
      throttle.retryAfter ? { 'Retry-After': String(throttle.retryAfter) } : {},
    );
  }

  const body = await readBody(request);
  if (!body) {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const result = validateQuote(body);
  if (!result.ok) {
    return json({ ok: false, errors: result.errors }, 422);
  }

  const data = result.data;
  const now = new Date();
  const receivedAt = now.toISOString();
  const id = crypto.randomUUID();
  const reference = `COT-${now.getUTCFullYear()}-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

  const canPersist = Boolean(env.DB);
  const canNotify = Boolean(env.RESEND_API_KEY && env.RESEND_FROM && env.QUOTE_TO_EMAIL);

  if (!canPersist && !canNotify) {
    return json(
      {
        ok: false,
        error:
          'El formulario todavía no está habilitado en el servidor. Escríbenos por otro canal o acércate a una sede.',
      },
      503,
    );
  }

  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO quote_requests
          (id, reference, created_at, status, doc_type, doc_number, name, phone, email,
           cargo_type, origin, destination, merchandise, weight, notes, ip_hash)
         VALUES (?, ?, ?, 'nuevo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          id,
          reference,
          receivedAt,
          data.docType,
          data.docNumber,
          data.name,
          data.phone,
          data.email,
          data.cargoType || 'General',
          data.origin,
          data.destination,
          data.merchandise,
          data.weight,
          data.notes ? `Medidas: ${data.dimensions}\n${data.notes}` : `Medidas: ${data.dimensions}`,
          await hashIp(ip),
        )
        .run();
    } catch {
      return json(
        { ok: false, error: 'No pudimos guardar tu solicitud. Inténtalo nuevamente en unos minutos.' },
        500,
      );
    }
  }

  if (canNotify) {
    await sendNotification(env, {
      subject: `Cotización ${reference} — ${data.name}`,
      html: emailHtml({ ...data, reference }),
      replyTo: data.email,
    });
  }

  return json({ ok: true, receivedAt, reference });
};
