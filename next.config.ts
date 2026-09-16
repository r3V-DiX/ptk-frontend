import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== 'production';

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' https: https://checkout.razorpay.com https://*.razorpay.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com data:;
  img-src 'self' data: blob: https:;
  connect-src 'self' http://localhost:* http://127.0.0.1:* http://192.168.*:* http://10.*:* http://172.*:* ws: wss: ${process.env.NEXT_PUBLIC_PTK_URL || ''} https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https:;
  frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https:;
  child-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https:;
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self' https://api.razorpay.com https://*.razorpay.com;
`.replace(/\s{2,}/g, ' ').trim();


const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: cspHeader,
  },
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