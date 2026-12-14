/**
 * src/lib/csp.ts
 *
 * Content-Security-Policy generator for Pentoolkit (PTK-003).
 *
 * Enforces:
 * 1. Nonce-based script execution with 'strict-dynamic' in production.
 * 2. Elimination of 'unsafe-inline', 'unsafe-eval', and wildcard 'https:' in production.
 * 3. Removal of private network IP ranges (192.168.*, 10.*, 172.*, localhost, 127.0.0.1) from production connect-src.
 * 4. Scoped host allowlists for third-party payment processing (Razorpay).
 */

export interface CspOptions {
  nonce: string;
  isDev?: boolean;
  backendUrl?: string;
}

export function buildCsp(options: CspOptions): string {
  const { nonce, isDev = false } = options;
  const rawBackend = options.backendUrl !== undefined
    ? options.backendUrl
    : (process.env.NEXT_PUBLIC_PTK_URL || '');
  const cleanBackend = rawBackend.trim().replace(/\/+$/, '');

  // Extract clean origin (scheme + host + port) if valid URL
  let backendOrigin = cleanBackend;
  try {
    if (cleanBackend.startsWith('http://') || cleanBackend.startsWith('https://')) {
      backendOrigin = new URL(cleanBackend).origin;
    }
  } catch {
    backendOrigin = cleanBackend;
  }

  // Script-src:
  // - Production: Nonce + strict-dynamic. Legacy fallback to trusted Razorpay checkout host.
  //   No 'unsafe-inline', no 'unsafe-eval', no wildcard 'https:'.
  // - Development: Nonce + 'unsafe-eval' for Next.js HMR source maps.
  const scriptSrc = isDev
    ? `'self' 'unsafe-eval' 'nonce-${nonce}' https://challenges.cloudflare.com https://checkout.razorpay.com https://*.razorpay.com`
    : `'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com https://checkout.razorpay.com https://*.razorpay.com`;

  // Derive the WebSocket origin from the backend origin: https:// → wss://, http:// → ws://.
  // This mirrors the exact transformation used by websocket-client.ts so the CSP
  // always permits exactly the WebSocket endpoint the frontend actually opens.
  // Falls back to the bare scheme wildcard when backendOrigin is empty (e.g. unset env).
  const wsOrigin = backendOrigin
    ? backendOrigin.replace(/^https?/, (scheme) => (scheme === 'https' ? 'wss' : 'ws'))
    : '';

  // Connect-src:
  // - Production: Strictly self, explicit backend HTTP(S) origin, explicit backend WSS origin,
  //   Razorpay, Google Fonts (preconnect), and Sentry.
  //   Zero localhost, zero 127.0.0.1, zero RFC1918 private ranges, zero wildcard https, zero bare wss:.
  // - Development: Permissive localhost/127.0.0.1/ws/wss for local dev servers.
  const connectSrcTargets = isDev
    ? `'self' http://localhost:* http://127.0.0.1:* ws: wss: ${backendOrigin} https://challenges.cloudflare.com https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://fonts.googleapis.com https://fonts.gstatic.com https://*.ingest.sentry.io https://*.sentry.io`
    : `'self' ${wsOrigin} ${backendOrigin} https://challenges.cloudflare.com https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://fonts.googleapis.com https://fonts.gstatic.com https://*.ingest.sentry.io https://*.sentry.io`.trim();

  const directives: string[] = [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com data:`,
    `img-src 'self' data: blob: https:`,
    `connect-src ${connectSrcTargets.replace(/\s+/g, ' ').trim()}`,
    `frame-src 'self' https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com`,
    `child-src 'self' https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' https://api.razorpay.com https://*.razorpay.com`,
    `frame-ancestors 'none'`,
  ];

  if (!isDev) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ').replace(/\s{2,}/g, ' ').trim();
}
