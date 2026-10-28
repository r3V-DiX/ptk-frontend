// src/app/api/telemetry/errors/route.ts
// First-party telemetry beacon ingestion route for client-side crash and error reports

import { NextRequest, NextResponse } from 'next/server';

const SENSITIVE_PATTERNS = [
  /bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g,
  /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi,
  // URL query parameters — catches OAuth callback (?code=, ?state=), tokens, and other
  // sensitive values that may appear in the `url` field of telemetry payloads.
  // This pattern was present in the client-side sanitizer but was missing server-side.
  /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi,
  /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi,
  /\bsess_[a-zA-Z0-9_-]{16,}\b/gi,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, // Credit card pattern
];

function redactSensitiveData(str: string): string {
  let cleaned = str;
  for (const pattern of SENSITIVE_PATTERNS) {
    cleaned = cleaned.replace(pattern, (match: string, p1: unknown, p2: unknown) => {
      // URL_QUERY pattern has two string capture groups (key prefix + value).
      // JavaScript passes the offset (a number) as the next arg when there is
      // only one capture group, so typeof checks reliably distinguish the two.
      if (typeof p1 === 'string' && typeof p2 === 'string') {
        return `${p1}[REDACTED]`;
      }
      // KEY_VALUE pattern has one capture group (p1=value; p2=offset number).
      // Preserve the key name up to and including the separator.
      if (typeof p1 === 'string') {
        const sepIdx = match.search(/[:=]/);
        const keyPart = sepIdx !== -1 ? match.slice(0, sepIdx + 1) : '';
        return `${keyPart}[REDACTED]`;
      }
      return '[REDACTED]';
    });
  }
  return cleaned;
}

export async function POST(req: NextRequest) {
  try {
    let payload: Record<string, unknown> = {};

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await req.json();
    } else {
      // Handles navigator.sendBeacon (sent as text/plain or blob)
      const rawText = await req.text();
      try {
        payload = JSON.parse(rawText);
      } catch {
        payload = { message: rawText };
      }
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';

    const userAgent = (typeof payload.user_agent === 'string' ? payload.user_agent : null) || req.headers.get('user-agent') || 'unknown';

    const errorEvent = {
      timestamp: new Date().toISOString(),
      type: payload.type || 'client_error',
      message: typeof payload.message === 'string' ? redactSensitiveData(payload.message) : 'Unknown client error',
      stack: typeof payload.stack === 'string' ? redactSensitiveData(payload.stack) : undefined,
      componentStack: typeof payload.componentStack === 'string' ? redactSensitiveData(payload.componentStack) : undefined,
      url: typeof payload.url === 'string' ? redactSensitiveData(payload.url) : undefined,
      user_id: payload.user_id ? String(payload.user_id) : undefined,
      org_id: payload.org_id ? String(payload.org_id) : undefined,
      request_id: payload.request_id ? String(payload.request_id) : undefined,
      client_ip: clientIp,
      user_agent: userAgent,
      tags: payload.tags && typeof payload.tags === 'object' ? payload.tags : undefined,
      breadcrumbs: Array.isArray(payload.breadcrumbs) ? payload.breadcrumbs : undefined,
      extra: payload.extra && typeof payload.extra === 'object' ? payload.extra : undefined,
    };

    // Apply a full-string redaction pass over the serialized event before logging.
    // Individual fields (message, stack, url) are redacted above, but nested values
    // inside `tags`, `extra`, and `breadcrumbs` are stored as-is from the payload.
    // Applying redactSensitiveData to the serialized output ensures any sensitive
    // string that survives field-level extraction (e.g. an OAuth token in extra.args)
    // is stripped from the server log, regardless of nesting depth.
    const serializedEvent = redactSensitiveData(JSON.stringify({ telemetry_error: errorEvent }));
    // Output structured JSON log for server-side observability systems (Datadog / CloudWatch / Loki / stdout)
    console.error(serializedEvent);

    return NextResponse.json({ success: true, recorded: true }, { status: 200 });
  } catch (err) {
    // Ingestion should never throw uncaught exceptions
    return NextResponse.json({ success: false, error: 'Ingestion error' }, { status: 400 });
  }
}
