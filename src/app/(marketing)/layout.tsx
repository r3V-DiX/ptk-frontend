// src/app/(marketing)/layout.tsx
// Marketing layout — no sidebar, no auth required
// Middleware: add '/', '/tools', '/tools/:path*' to PUBLIC_ROUTES

import type { Metadata } from 'next';
import './marketing.css';
import ScrollToTop from './components/ScrollToTop';
import { CursorSpotlight } from './components/motion';

export const metadata: Metadata = {
  title: 'Pentoolkit — Professional Security Scanning & Attack Surface Management',
  description:
    '20+ integrated security tools. One platform. Scan, analyze, report, and monitor your entire attack surface with AI-powered vulnerability remediation. Start free.',
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mk-root">
      <CursorSpotlight />
      {children}
      <ScrollToTop />
    </div>
  );
}
