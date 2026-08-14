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
          <div className="relative h-screen w-screen overflow-hidden bg-[var(--bg-app)] text-foreground flex flex-col select-none">
            {/* Ambient Background Accents */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {/* Radial gradient lights */}
              <div className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-gradient-to-b from-[var(--accent-primary)]/10 via-[var(--accent-primary)]/4 to-transparent blur-3xl" />
              <div className="absolute -bottom-[20%] left-1/4 w-[600px] h-[400px] rounded-full bg-blue-600/5 blur-3xl" />
              <div className="absolute top-1/3 -right-[10%] w-[500px] h-[500px] rounded-full bg-indigo-500/5 blur-3xl" />

              {/* Ultra-subtle engineering grid */}
              <div 
                className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04]"
                style={{
                  backgroundImage: `radial-gradient(var(--text-primary) 1px, transparent 1px)`,
                  backgroundSize: '24px 24px',
                }}
              />
            </div>

            {/* Content Container (Strict No-Scroll) */}
            <div className="relative z-10 flex flex-col h-full w-full overflow-hidden">
              {children}
            </div>
          </div>
        </ConsentProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}
