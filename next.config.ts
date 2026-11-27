import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== 'production';

// Static baseline security headers applied to all responses.
// Dynamic, nonce-based Content-Security-Policy (CSP) is generated per-request in src/middleware.ts.
export const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  compiler: {
    removeConsole: !isDev ? { exclude: ['error', 'warn'] } : false,
  },
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
  // Aggressively dispose inactive compiled pages in dev memory
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
  // Restrict in-memory fetch/data cache
  cacheMaxMemorySize: 50 * 1024 * 1024,
  experimental: {
    // Transform barrel file imports into direct file imports to avoid loading thousands of icon/module ASTs into RAM
    optimizePackageImports: [
      'lucide-react',
      '@heroicons/react',
      '@phosphor-icons/react',
      '@tanstack/react-query',
      'axios',
      'geist',
      'zustand',
      'react-markdown',
      'remark-gfm',
    ],
    // Reduce Webpack heap footprint when using Webpack
    webpackMemoryOptimizations: true,
  },
  async rewrites() {
    const backendUrl = (process.env.NEXT_PUBLIC_PTK_URL || 'http://localhost:8000').replace(/\/$/, '');
    return [
      {
        source: '/r/:token*',
        destination: `${backendUrl}/r/:token*`,
      },
      {
        source: '/api/v2/:path*',
        destination: `${backendUrl}/api/v2/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // Override Referrer-Policy to no-referrer for the OAuth callback route.
        // This takes effect when Next.js serves directly (local dev, test, CI).
        //
        // NOTE: In the production nginx deployment, nginx/pentoolkit.conf
        // uses proxy_hide_header Referrer-Policy and then re-adds headers at
        // the server block level. The /auth/callback location block in that config
        // explicitly sets Referrer-Policy: no-referrer to enforce this policy
        // through the nginx layer. Both layers are required:
        //   - This entry: covers direct-Next.js access and acts as documentation
        //   - nginx location ^~ /auth/callback: enforces it in production
        source: '/auth/callback',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
};

export default nextConfig;