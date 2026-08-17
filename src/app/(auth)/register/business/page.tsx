'use client';
// src/app/(auth)/register/business/page.tsx
// FI-A5.1B Part1 — Business Signup route (/register/business). Thin page shell:
// the content lives in BusinessSignupContent (business-email entry + OTP
// verification + the profile/organization seam). Mirrors the individual
// register page pattern (thin shell → content) so each file stays small.
//
// Note: this is the established route convention — the (auth) route group is
// stripped from the URL, so register lives at /register and business signup at
// /register/business (the middleware lists /register and /register/business as
// public auth routes).

import { Suspense } from 'react';
import { BusinessSignupContent } from './BusinessSignupContent';

function CenteredSpinner() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default function BusinessSignupPage() {
  return (
    <Suspense fallback={<CenteredSpinner />}>
      <BusinessSignupContent />
    </Suspense>
  );
}
