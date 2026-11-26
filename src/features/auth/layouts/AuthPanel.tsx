'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import type { AuthLayoutSurfaceProps } from '../types';
import '../styles/auth-layout.css';

export function AuthPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <div
      className={cn(
        'w-full max-w-[450px] mx-auto bg-white rounded-2xl border border-slate-100 p-5 sm:p-7 md:p-9 auth-form-card transition-all',
        className,
      )}
    >
      {children}
    </div>
  );
}

export default AuthPanel;
