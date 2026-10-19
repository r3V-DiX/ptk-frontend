'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import { CheckCircle2, Shield } from 'lucide-react';
import type { AuthLayoutSurfaceProps } from '../types';
import { SecurityOverviewCard } from '../components/showcase/SecurityOverviewCard';
import '../styles/auth-layout.css';

const FEATURES = [
  '25+ security tools',
  'AI-assisted remediation',
  'Continuous security visibility',
];

export function AuthBrandPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <div
      className={cn(
        'auth-brand-panel relative flex w-full flex-col justify-between overflow-y-auto',
        'px-6 py-6 md:px-8 md:py-6 lg:px-11 lg:py-8 max-h-[840px]:py-5',
        className,
      )}
    >
      {/* Ambient background glows and mesh */}
      <div aria-hidden="true" className="auth-brand-glow-top" />
      <div aria-hidden="true" className="auth-brand-glow-bottom" />
      <div aria-hidden="true" className="auth-brand-mesh-grid" />

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-col gap-4 lg:gap-5 xl:gap-6 max-h-[840px]:gap-3.5 w-full max-w-xl mx-auto my-auto">
        {/* Brand Logo Header */}
        <div className="flex items-center">
          <img 
            src="/logo-white.svg" 
            alt="Pentoolkit" 
            className="h-10 sm:h-11 w-auto object-contain select-none filter drop-shadow-[0_2px_12px_rgba(99,102,241,0.2)]" 
          />
        </div>

        {/* Hero Headline & Subtitle */}
        <div className="flex flex-col gap-2 max-h-[840px]:gap-1.5">
          <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-extrabold tracking-tight text-white leading-[1.15]">
            Security testing,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-purple-400">
              unified.
            </span>
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-300 max-w-lg font-normal">
            Discover vulnerabilities across applications, APIs, and infrastructure with 25+ security tools and AI-powered insights.
          </p>
        </div>

        {/* Feature Checkpoints */}
        <div className="flex flex-col gap-2 max-h-[840px]:gap-1.5">
          {FEATURES.map((text) => (
            <div key={text} className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-slate-200">
                {text}
              </span>
            </div>
          ))}
        </div>

        {/* Security Overview Showcase Card (Interactive & Animated) */}
        <div className="w-full pt-0.5">
          <SecurityOverviewCard />
        </div>

        {children}
      </div>

      {/* Bottom Trust Badge */}
      <div className="relative z-10 flex items-center gap-2 pt-3 text-slate-400 text-xs font-medium">
        <Shield size={14} className="text-slate-400 shrink-0" />
        <span>Trusted by security teams worldwide</span>
      </div>
    </div>
  );
}

export default AuthBrandPanel;
