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
    // Limit Turbopack memory consumption
    turbopackMemoryLimit: 2048 * 1024 * 1024,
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
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;