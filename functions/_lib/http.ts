/**
 * Shared helpers for the Cloudflare Pages Function that backs the quote form.
 * Kept in a `_lib` folder so Pages does not route it.
 */

export interface Env {
  /** D1 database (see server/schema.sql). */
  DB?: D1Database;
  /** Optional KV namespace used for submission throttling. */
  RATE_LIMIT?: KVNamespace;
  /** Destination inbox for new quote requests. */
  QUOTE_TO_EMAIL?: string;
  /** Resend API key. Notifications are skipped when missing. */
  RESEND_API_KEY?: string;
  /** Verified sender, e.g. "TLR Express <web@tlrexpress.pe>". */
  RESEND_FROM?: string;
  /** Comma-separated list of allowed browser origins. */
  ALLOWED_ORIGIN?: string;
}

const MAX_BODY_BYTES = 32 * 1024;

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

export function methodNotAllowed(allow = 'POST'): Response {
  return json({ ok: false, error: 'Método no permitido.' }, 405, { Allow: allow });
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf;
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return 'unknown';
}

/**
 * Same-origin guard. Browsers send `Origin` on cross-origin POSTs; when the
 * allowed list is configured we reject anything that does not match.
 */
export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const allowed = (env.ALLOWED_ORIGIN ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  return allowed.includes(origin);
}

/**
 * Fixed-window throttle backed by KV. Fails open when KV is not bound so a
 * missing optional binding cannot take the form offline.
 */
export async function checkRateLimit(
  env: Env,
  bucket: string,
  ip: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; retryAfter?: number }> {
  if (!env.RATE_LIMIT) return { allowed: true };

  const now = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(now / windowSeconds) * windowSeconds;
  const key = `rl:${bucket}:${ip}:${windowStart}`;

  try {
    const current = Number((await env.RATE_LIMIT.get(key)) ?? '0');
    if (Number.isFinite(current) && current >= limit) {
      return { allowed: false, retryAfter: windowStart + windowSeconds - now };
    }
    await env.RATE_LIMIT.put(key, String(current + 1), {
      expirationTtl: windowSeconds + 60,
    });
  } catch {
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * Parse a JSON or form-encoded body into a plain object. HTML form submits send
 * `consent=on`, so checkbox values are normalised to booleans.
 */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get('content-type') ?? '';

  let text: string;
  try {
    text = await request.text();
  } catch {
    return null;
  }

  if (text.length > MAX_BODY_BYTES) return null;

  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return parsed as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(text);
    const result: Record<string, unknown> = {};
    params.forEach((value, key) => {
      result[key] = value;
    });
    if (result.consent === 'on') result.consent = true;
    return result;
  }

  return null;
}

interface EmailInput {
  subject: string;
  html: string;
  replyTo?: string;
  /** Defaults to QUOTE_TO_EMAIL when omitted. */
  to?: string[];
}

/** Best-effort notification email. Never blocks persistence on failure. */
export async function sendNotification(env: Env, input: EmailInput): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return false;

  const recipients = input.to?.length ? input.to : env.QUOTE_TO_EMAIL ? [env.QUOTE_TO_EMAIL] : [];
  if (recipients.length === 0) return false;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM,
        to: recipients,
        subject: input.subject,
        html: input.html,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Stable, non-reversible IP fingerprint for abuse investigation. */
export async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}
