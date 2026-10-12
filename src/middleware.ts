// Path: src/middleware.ts
// Middleware — Cookie name updated to r_suite_session (set by shared-service)

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { buildCsp } from '@/lib/csp';

// ============================================
// CONFIGURATION
// ============================================

/**
 * Routes that don't require authentication
 */
const PUBLIC_ROUTES = [
  '/login',
  '/register',
  '/register/business',
  '/pricing',
  '/google',
  '/callback',
  '/policy',
  '/privacy-policy',
  '/privacy-center',
  '/terms-and-conditions',
  '/contact',
  '/join',
];

/**
 * Auth routes — redirect away if already authenticated
 */
const AUTH_ROUTES = ['/login', '/register', '/register/business'];

// ============================================
// HELPERS
// ============================================

/**
 * Generates per-request cryptographic nonce and Content-Security-Policy header,
 * passing nonce to Server Components via request header and attaching CSP to response.
 */
function createResponseWithCsp(request: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const isDev = process.env.NODE_ENV === 'development';
  const csp = buildCsp({ nonce, isDev });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('content-security-policy', csp);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

// ============================================
// MIDDLEWARE
// ============================================

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Skip middleware for Next.js internals & static files ─────────────────

const STATIC_FILE_REGEX = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot|map|json|txt|xml|pdf)$/i;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/r/') ||
    pathname === '/favicon.ico' ||
    STATIC_FILE_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  // ── Check session cookie ──────────────────────────────────────────────────

  // r_suite_session is set by shared-service on successful OTP/Google login.
  // ptk_v2_auth is a client-side PRESENCE marker written by sessionStore when an
  // Auth V2 bearer session is established (applySession) and cleared on clear().
  // It is NOT a credential — it holds no token, the API never trusts it, and it
  // only lets the app shell load so the client can resolve the real V2 session
  // through the bearer token (getCurrentUser, dual-mode V2-first). Real access
  // is always enforced by the backend.
  const sessionCookie = request.cookies.get('r_suite_session');
  const v2PresenceCookie = request.cookies.get('ptk_v2_auth');
  const hasSession = !!sessionCookie || !!v2PresenceCookie;

  // ── Callback — always allow ───────────────────────────────────────────────

  if (pathname === '/callback' || pathname.startsWith('/auth/callback')) {
    return createResponseWithCsp(request);
  }

  // ── Root route ────────────────────────────────────────────────────────────
  // Must be checked BEFORE auth routes and public routes so it doesn't fall
  // through to the protected redirect.

  if (pathname === '/') {
    if (hasSession) {
      // Logged in → send to dashboard
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // Not logged in → show landing page
    return createResponseWithCsp(request);
  }

  // ── Marketing / tool pages — always public ────────────────────────────────

  if (pathname.startsWith('/tools')) {
    return createResponseWithCsp(request);
  }

  // ── Auth routes (login, register) ─────────────────────────────────────────
  // If already logged in, bounce back to root (which redirects to dashboard).
  // Never bounce when search params indicate explicit auth states (expired, error, registered).

  const isExplicitAuthAction =
    request.nextUrl.searchParams.has('expired') ||
    request.nextUrl.searchParams.has('error') ||
    request.nextUrl.searchParams.has('registered');

  if (AUTH_ROUTES.includes(pathname) && hasSession && !isExplicitAuthAction) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // ── Explicit public routes ────────────────────────────────────────────────

  if (PUBLIC_ROUTES.includes(pathname)) {
    return createResponseWithCsp(request);
  }

  // ── Protected routes ──────────────────────────────────────────────────────

  if (!hasSession) {
    const loginPage =
      pathname.startsWith('/r-admin') || pathname.startsWith('/pentester')
        ? '/google'
        : '/login';

    const loginUrl = new URL(loginPage, request.url);
    const fullPath = request.nextUrl.search
      ? `${pathname}${request.nextUrl.search}`
      : pathname;
    loginUrl.searchParams.set('redirect', fullPath);
    if (loginPage === '/login') {
      loginUrl.searchParams.set('expired', 'true');
    }
    return NextResponse.redirect(loginUrl);
  }

  // Has session — allow through.
  // Client-side ProtectedRoute handles role-based access.
  return createResponseWithCsp(request);
}

// ============================================
// MATCHER
// ============================================

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot|map|json|txt|xml|pdf)$).*)'],
};

/**
 * HOW THIS WORKS:
 *
 * 1. User visits / without session
 *    → Shows landing page
 *
 * 2. User visits / with session
 *    → Redirected to /dashboard
 *
 * 3. User visits /login or /register with session
 *    → Redirected to / → then to /dashboard
 *
 * 4. User visits /login or /register without session
 *    → Allowed through (public route)
 *
 * 5. User visits /tools or /tools/* without session
 *    → Allowed through (marketing pages, always public)
 *
 * 6. User visits /dashboard or any protected route without session
 *    → Redirected to /login?redirect=/dashboard
 *
 * 7. User visits /r-admin/* or /pentester/* without session
 *    → Redirected to /google (Google OAuth)
 */