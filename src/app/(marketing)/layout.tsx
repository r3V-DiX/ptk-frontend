// src/app/(marketing)/layout.tsx
// Marketing layout — no sidebar, no auth required
// Middleware: add '/', '/tools', '/tools/:path*' to PUBLIC_ROUTES

import type { Metadata } from 'next';
import './marketing.css';
import ScrollToTop from './components/ScrollToTop';
import { CursorSpotlight } from './components/motion';

export const metadata: Metadata = {
  title: 'Pentoolkit — Professional Security Scanning',
  description:
    '13 tools. One platform. Your servers. Scan, analyze, report, and monitor your attack surface — self-hosted, open source, free.',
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
