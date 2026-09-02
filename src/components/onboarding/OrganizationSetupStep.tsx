'use client';

/**
 * src/components/onboarding/OrganizationSetupStep.tsx
 *
 * FE-ONB-V2-2 (Part 2) — Business organization creation step.
 * POST /api/v2/organizations (ONB-V2-1) creates org + org-owned workspace +
 * owner membership atomically, reusing the shared owner_onboarding composition.
 *
 * Called by OnboardingGate once consent is accepted (business, no org yet).
 * The workspace name is NOT a separate input — the backend derives the
 * initial workspace name from the organization name (§3 of ONB-V2-1 spec;
 * `organizations.py` passes `workspace_name=body.name`) — there is no
 * workspace_name field in the create contract to collect.
 *
 * Success flow (do NOT assume the create response alone means the context is
 * ready): after creation, this step re-fetches GET /auth/session — the same
 * source-of-truth verification `OrgWorkspaceSetup` uses — and only calls
 * `onComplete` once the session confirms authenticated + the resolved
 * organization/workspace match what was just created. Reuses `ConfirmationStep`
 * (FE-ONB-V2-1) for that verification UI rather than duplicating it.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, UploadCloud, X } from 'lucide-react';

import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';

import { Button, LoadingButton } from '@/features/auth/components/buttons';
import { AuthInput } from '@/features/auth/components/forms';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthContent, AuthPanel, AuthSection, AuthenticationShell } from '@/features/auth/layouts';
import { ConfirmationStep } from './ConfirmationStep';
import { contextErrorText } from './setupShared';

import type { V2OrganizationCreateResponse, V2SessionResponse } from '@/features/auth/types/v2';

import { processLogoImageFile } from '@/lib/utils/image';

// Mirrors the backend contract exactly (organization_service.py `_validate_name`
// / workspace_service_v2.py): required, 200 characters or fewer. Do not invent
// a stricter limit — a name the backend would accept must not be rejected here.
const MAX_ORG_NAME_LENGTH = 200;
// The organization `description` column is an unbounded Text field — the
// backend defines no length contract for it. This is a UX-only soft cap.
const MAX_DESCRIPTION_LENGTH = 500;

export interface OrganizationSetupStepProps {
  /** Called once the organization + workspace are created AND confirmed by GET /auth/session. */
  onComplete: (session: V2SessionResponse) => void;
  /** Back to consent wall (user wants to change mind or retry). */
  onBack: () => void;
}

type StepPhase = 'form' | 'confirm';

export function OrganizationSetupStep({ onComplete, onBack }: OrganizationSetupStepProps) {
  const [phase, setPhase] = useState<StepPhase>('form');
  const [orgName, setOrgName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ orgName?: string; description?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // The just-created org/workspace — verified against GET /auth/session below,
  // never assumed correct from the create response alone.
  const [created, setCreated] = useState<V2OrganizationCreateResponse | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const confirmStarted = useRef(false);

  const clearFieldError = (key: 'orgName' | 'description') => {
    setFieldErrors((f) => ({ ...f, [key]: undefined }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setSubmitError(null);
      const dataUri = await processLogoImageFile(file);
      setLogoUrl(dataUri);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to process logo image.');
    }
  };

  const removeLogo = () => {
    setLogoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateOrgName = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return 'Enter your organization name.';
    if (trimmed.length > MAX_ORG_NAME_LENGTH) return `Keep your organization name to ${MAX_ORG_NAME_LENGTH} characters or fewer.`;
    return null;
  };

  const validateDescription = (value: string): string | null => {
    if (value.length > MAX_DESCRIPTION_LENGTH) return `Keep description under ${MAX_DESCRIPTION_LENGTH} characters.`;
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const orgNameErr = validateOrgName(orgName);
    const descriptionErr = validateDescription(description);

    if (orgNameErr || descriptionErr) {
      setFieldErrors({
        orgName: orgNameErr ?? undefined,
        description: descriptionErr ?? undefined,
      });
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const result = await authServiceV2.createV2Organization({
        name: orgName.trim(),
        description: description.trim() || null,
        logo_url: logoUrl,
        plan: null,
        data_residency: null,
      });

      // Apply the returned context optimistically (existing header/session
      // reads benefit immediately), but this alone is NOT proof the context is
      // ready — the confirm phase below verifies it via GET /auth/session.
      sessionStore.applyContext({
        active_org_id: result.organization_id,
        active_workspace_id: result.workspace_id,
      });

      setCreated(result);
      setPhase('confirm');
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: { message?: string; detail?: string; code?: string } } };
        error?: { message?: string; detail?: string; code?: string };
        message?: string;
      };
      const message =
        e?.response?.data?.message ||
        e?.response?.data?.error?.message ||
        e?.response?.data?.error?.detail ||
        e?.error?.message ||
        e?.error?.detail ||
        (err instanceof Error ? err.message : 'Unable to create your organization. Please try again.');
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // GET /auth/session — the source of truth AFTER creation. A successful
  // POST alone is not proof the context is ready; verify the identity is
  // still authenticated and the resolved org/workspace match what was just
  // created (ContextResolutionService.resolve falls back to the caller's
  // sole ACTIVE membership, so this is expected to match on the first try —
  // but it is verified, never assumed).
  const runConfirmation = useCallback(async () => {
    if (!created) return;
    setConfirmError(null);
    try {
      const session = await authServiceV2.getV2Session();
      const orgMatches = session.organization?.id === created.organization_id;
      const wsMatches = session.workspace?.id === created.workspace_id;
      if (!session.authenticated || !orgMatches || !wsMatches) {
        setConfirmError('Pentoolkit could not confirm your new organization. Please try again.');
        return;
      }
      setConfirmed(true);
      onComplete(session);
    } catch (err) {
      setConfirmError(contextErrorText(err));
    }
  }, [created, onComplete]);

  useEffect(() => {
    if (phase !== 'confirm' || confirmStarted.current) return;
    confirmStarted.current = true;
    const timer = setTimeout(() => void runConfirmation(), 0);
    return () => clearTimeout(timer);
  }, [phase, runConfirmation]);

  const retryConfirmation = useCallback(() => {
    confirmStarted.current = false;
    void runConfirmation();
  }, [runConfirmation]);

  if (phase === 'confirm') {
    return (
      <ConfirmationStep
        confirmed={confirmed}
        error={confirmError}
        orgName={created?.organization.name ?? null}
        workspaceName={created?.workspace.name ?? null}
        onRetry={retryConfirmation}
      />
    );
  }

  return (
    <AuthenticationShell mode="centered">
      <AuthContent>
        <AuthPanel>
          <AuthSection>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Create your organization</h1>
              <p className="text-sm text-muted-foreground">
                Your organization groups workspaces and members. A default workspace will be created from this name.
              </p>
            </div>

            {submitError && (
              <FormAlert variant="error" title="Unable to create organization" className="auth-fade-in">
                {submitError}
              </FormAlert>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              {/* Logo Branding Dropzone */}
              <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <OrgAvatar name={orgName || 'Org'} logoUrl={logoUrl} size={50} showDot={false} />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs"
                    >
                      <UploadCloud size={13} className="text-[var(--accent-primary-text)]" />
                      {logoUrl ? 'Change Logo' : 'Upload Company Logo'}
                    </button>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={removeLogo}
                        disabled={isSubmitting}
                        className="px-2 py-1.5 rounded-lg text-xs font-medium text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground m-0">
                    Optional square image up to 2MB (PNG, JPG, SVG, WebP).
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>

              <AuthInput
                id="org-name"
                label="Organization name"
                value={orgName}
                onChange={(e) => {
                  setOrgName(e.target.value);
                  if (fieldErrors.orgName) clearFieldError('orgName');
                }}
                error={fieldErrors.orgName}
                required
                autoComplete="organization"
                disabled={isSubmitting}
                description="Your company or team name — shown to members and used to group your workspaces."
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="org-description" className="text-sm font-medium text-foreground">
                  Description (optional)
                </label>
                <textarea
                  id="org-description"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description) clearFieldError('description');
                  }}
                  className="flex h-24 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-input)] px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="A short description of your organization — visible to members."
                  disabled={isSubmitting}
                  rows={3}
                />
                {fieldErrors.description && (
                  <p className="text-sm text-[var(--sev-high-text)]" role="alert">
                    {fieldErrors.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  A short description of your organization — visible to members.
                </p>
              </div>

              <AuthActions
                primary={
                  <LoadingButton
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={isSubmitting}
                    loadingLabel="Creating organization…"
                    icon={ArrowRight}
                  >
                    Create organization
                  </LoadingButton>
                }
                secondary={
                  <Button variant="secondary" size="lg" fullWidth onClick={onBack} disabled={isSubmitting}>
                    Back
                  </Button>
                }
              />
            </form>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default OrganizationSetupStep;