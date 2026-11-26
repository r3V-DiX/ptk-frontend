'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Sun, Moon, User, CaretDown, SignOut as LogOut } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { cn } from '@/lib/cn';

export type OnboardingStepKey = 'account-type' | 'consent' | 'setup' | 'plans';

function PentoolkitBrandMark({ className = 'h-6 w-auto' }: { className?: string }) {
  return (
    <svg width="24" height="28" viewBox="0 0 68 85" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M30.8955 23.0429L22.246 28.6647C21.6508 29.0516 21.6369 29.9181 22.2195 30.3238L32.5 37.4831L20.6803 45.8971C19.626 46.6476 19 47.8617 19 49.1558V75.4912C19 76.1257 19.301 76.7225 19.8112 77.0996L27.3112 82.6431C28.6314 83.6189 30.5 82.6764 30.5 81.0347V54.6182C30.5 53.9233 30.8606 53.2783 31.4525 52.9144L46.0475 43.9415C46.6394 43.5776 47 42.9326 47 42.2378V32.1839C47 31.4948 46.6453 30.8542 46.0612 30.4886L34.1221 23.0154C33.1328 22.3961 31.8741 22.4068 30.8955 23.0429Z" fill="url(#brand_paint0)"/>
      <path d="M10.5 27.7048V66C4.03696 62.5586 1.90884 59.7676 0.125023 53.9169C0.0411781 53.6419 0 53.354 0 53.0665V21.7158C0 20.6527 0.562625 19.669 1.47894 19.13L34 0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V52.3791C67.5 53.0754 67.1379 53.7216 66.5439 54.0851L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212L57.0077 48.0788C57.6222 47.7204 58 47.0626 58 46.3513V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318L34 12L11.9646 25.1275C11.0564 25.6685 10.5 26.6476 10.5 27.7048Z" fill="#0158FC"/>
      <path d="M56.5116 25.1318L34 12V0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V51.6857C67.5 52.4732 66.6319 52.9517 65.966 52.5312L58.932 48.0886C58.3518 47.7222 58 47.0839 58 46.3977V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318Z" fill="url(#brand_paint1)"/>
      <path d="M34.9923 60.9212L56.951 48.1119C57.5956 47.7359 58.3959 47.75 59.0268 48.1485L66.1401 52.6411C66.7666 53.0368 66.7601 53.9527 66.128 54.3396L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212Z" fill="#022361"/>
      <defs>
        <linearGradient id="brand_paint0" x1="33" y1="22" x2="33" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="#001C50"/>
          <stop offset="1" stopColor="#0040B6"/>
        </linearGradient>
        <linearGradient id="brand_paint1" x1="36" y1="5" x2="50.75" y2="53.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00B6FC"/>
          <stop offset="1" stopColor="#007DFC"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

export interface OnboardingHeaderProps {
  currentStep: OnboardingStepKey;
  backHref?: string;
  onBack?: () => void;
  showBack?: boolean;
}

export function OnboardingHeader({
  currentStep,
  backHref,
  onBack,
  showBack = true,
}: OnboardingHeaderProps) {
  const router = useRouter();
  const { user, logout, completeLogout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { accountType } = useOnboardingStore();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  // Dynamic steps: if accountType is 'individual', setup step is omitted in progress display
  const isBusiness = accountType === 'business';
  const steps: { key: OnboardingStepKey; label: string }[] = isBusiness
    ? [
        { key: 'account-type', label: 'Account' },
        { key: 'consent', label: 'Consent' },
        { key: 'setup', label: 'Setup' },
        { key: 'plans', label: 'Plans' },
      ]
    : [
        { key: 'account-type', label: 'Account' },
        { key: 'consent', label: 'Consent' },
        { key: 'plans', label: 'Plans' },
      ];

  const currentIdx = steps.findIndex((s) => s.key === currentStep);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  const handleLogout = async () => {
    await logout(undefined, { redirect: false });
    setLogoutModalOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md transition-colors">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Back Action */}
          <div className="flex items-center gap-3">
            {showBack && currentIdx > 0 && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back to previous step"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-700/80 cursor-pointer shadow-2xs"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            )}

            <Link
              href="/"
              className="flex items-center gap-2.5 text-slate-900 dark:text-white transition hover:opacity-90 shrink-0"
            >
              <PentoolkitBrandMark className="h-6 w-auto" />
              <div className="flex flex-col">
                <span className="font-extrabold tracking-tight text-xs uppercase text-slate-900 dark:text-white leading-none">
                  Pentoolkit
                </span>
                <span className="text-[10px] text-slate-400 font-normal leading-tight mt-0.5">
                  Automated Security Assessments
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Stepper */}
          <nav aria-label="Onboarding progress" className="hidden md:flex items-center gap-2">
            <ol className="flex items-center gap-2 lg:gap-3">
              {steps.map((step, i) => {
                const done = i < currentIdx;
                const active = i === currentIdx;
                return (
                  <li key={step.key} className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-all',
                          done && 'bg-indigo-600 text-white shadow-2xs',
                          active && 'border-2 border-indigo-600 text-indigo-600 font-bold bg-white dark:bg-slate-900',
                          !done && !active && 'border border-slate-300 dark:border-slate-700 text-slate-400 bg-white dark:bg-slate-800'
                        )}
                        aria-hidden="true"
                      >
                        {done ? <Check size={11} weight="bold" /> : i + 1}
                      </span>
                      <span
                        className={cn(
                          'text-xs transition-colors',
                          active ? 'text-slate-900 dark:text-white font-bold' : done ? 'text-slate-700 dark:text-slate-300 font-medium' : 'text-slate-400 dark:text-slate-500'
                        )}
                        aria-current={active ? 'step' : undefined}
                      >
                        {step.label}
                      </span>
                    </div>
                    {i < steps.length - 1 && (
                      <span
                        className={cn(
                          'h-px w-3 lg:w-6 transition-colors',
                          done ? 'bg-indigo-500/60' : 'bg-slate-200 dark:bg-slate-700'
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Right: Theme Toggle + User Pill + Sign Out */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer shadow-2xs"
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={15} weight="bold" className="text-amber-400" />
              ) : (
                <Moon size={15} weight="bold" className="text-indigo-600" />
              )}
            </button>

            {user?.email && (
              <div className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs">
                <User size={13} className="text-slate-400" />
                <span className="max-w-[170px] truncate">{user.email}</span>
                <CaretDown size={11} className="text-slate-400" />
              </div>
            )}

            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-500 hover:text-red-500 hover:border-red-500/30 hover:bg-red-500/10 cursor-pointer transition shadow-2xs"
            >
              <LogOut size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onLogout={handleLogout}
        onAfterClose={() => completeLogout()}
      />
    </>
  );
}

export default OnboardingHeader;
