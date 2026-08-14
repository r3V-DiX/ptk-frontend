'use client';

import React from 'react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { ToastProvider } from '@/contexts/toast-context';
import { ConsentProvider } from '@/contexts/consent-context';

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <ToastProvider>
        <ConsentProvider>
          <div className="min-h-screen w-full bg-[var(--bg-app)] text-foreground">
            {children}
          </div>
        </ConsentProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}
