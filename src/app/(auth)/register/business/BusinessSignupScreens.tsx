'use client';
// src/app/(auth)/register/business/BusinessSignupScreens.tsx
// FI-A5.1B Part2 — terminal screens for the business profile step.
//
// Split out of BusinessSignupProfile.tsx to stay under the 350-line rule. Two
// safe, non-success states the register/complete call can land in:
//
// 1. JoinDeferredScreen — 400 JOIN_DECISION_ERROR (REQUEST_ACCESS /
//    INVITE_REQUIRED / SSO_REQUIRED / BLOCKED). The backend owns the join path;
//    the frontend never fakes success nor creates a placeholder org/membership.
// 2. AccountExistsScreen — 409 ACCOUNT_ALREADY_EXISTS. A clear message + a
//    Sign in offer, never a duplicate account.

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
  AuthSection,
  AuthActions,
} from '@/features/auth/layouts';
import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';

import { TERMS_FOOTER } from '../RegisterShared';

/** Shared AuthenticationShell scaffold for a terminal business-signup screen. */
function TerminalShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>{children}</AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

// ── Deferred join decision (400 JOIN_DECISION_ERROR) ─────────────────────────

export function JoinDeferredScreen({ onSignIn }: { onSignIn: () => void }) {
  return (
    <TerminalShell>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Workspace not ready yet</h1>
        <p className="text-sm text-muted-foreground">
          Your organization isn’t ready for self-service onboarding yet. Contact your administrator to finish
          setting up your access.
        </p>
      </div>

      <FormAlert variant="info" title="No changes were made">
        No organization or workspace was created, and no access was granted.
      </FormAlert>

      <AuthActions
        primary={
          <Button variant="primary" size="lg" fullWidth onClick={onSignIn}>
            Back to Sign In
          </Button>
        }
      />
    </TerminalShell>
  );
}

// ── Account already exists (409 ACCOUNT_ALREADY_EXISTS) ─────────────────────

export function AccountExistsScreen({
  email,
  onSignIn,
  onRestart,
}: {
  email: string;
  onSignIn: () => void;
  onRestart: () => void;
}) {
  return (
    <TerminalShell>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Account already exists</h1>
        <p className="text-sm text-muted-foreground">
          An account already exists for <strong className="font-semibold text-foreground">{email}</strong>. Sign in
          to continue, or use a different email to set up a new workspace.
        </p>
      </div>

      <AuthActions
        primary={
          <Button variant="primary" size="lg" fullWidth onClick={onSignIn}>
            Sign in
          </Button>
        }
        secondary={
          <Button variant="secondary" size="lg" fullWidth onClick={onRestart}>
            Use a different email
          </Button>
        }
      />
    </TerminalShell>
  );
}
