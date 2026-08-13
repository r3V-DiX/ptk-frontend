'use client';
// src/app/(auth)/register/page.tsx
// FI-A3.2 Task 3 — Create Account route (/auth/register). Thin page shell: the
// content lives in RegisterContent (create-account form) + RegisterVerification
// (verification-required transition) so each file stays under the 350-line
// limit. Suspense is required because RegisterContent reads useSearchParams
// (expired / error / redirect).

import { Suspense } from 'react';
import { RegisterContent } from './RegisterContent';
import { CenteredSpinner } from './RegisterShared';

export default function RegisterPage() {
  return (
    <Suspense fallback={<CenteredSpinner />}>
      <RegisterContent />
    </Suspense>
  );
}
