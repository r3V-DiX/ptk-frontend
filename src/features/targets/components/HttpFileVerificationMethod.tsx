'use client';
// src/features/targets/components/HttpFileVerificationMethod.tsx
// HTTP Well-Known challenge view — "Setup steps" + "Verification file" cards (rendered as two grid children).

import React from 'react';
import { FileText, ListChecks } from 'lucide-react';
import type { OwnershipChallenge } from '../services/targets.service';
import { safeText } from '../intelligence/safe-text';
import { OwnershipCard, OwnershipCopyField, OwnershipNotes, OwnershipStepsCard, OwnershipTokenLost, OwnershipVerifyFooter } from './OwnershipCardParts';

interface Props {
  challenge: OwnershipChallenge;
  onVerify: () => void;
  working: boolean;
  actionError: string | null;
  actionMessage: string | null;
  lastChecked?: Date | null;
  onSwitchMethod?: () => void;
  onRegenerate?: () => void;
}

export function translateHttpError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes('status 404'))
    return 'The verification file was not found at the expected HTTPS URL. Check that the file exists at the correct path and is publicly accessible over HTTPS.';
  if (m.includes('ssl certificate') || m.includes('ssl handshake') || m.includes('tls'))
    return 'The HTTPS endpoint could not be reached due to a TLS/certificate error. Ensure the site has a valid, publicly trusted TLS certificate.';
  if (m.includes('tcp connection') || m.includes('connection refused') || m.includes('connection error'))
    return 'Could not connect to the server over HTTPS. Ensure the site is publicly reachable and port 443 is open.';
  if (m.includes('redirect'))
    return 'The server redirected the request. The file must be served directly at the HTTPS URL with no redirects.';
  if (m.includes('mismatch') || m.includes('token content'))
    return 'The file contents do not match the expected token. Ensure the file contains exactly the token value with no extra whitespace or encoding.';
  if (m.includes('empty response'))
    return 'The server returned an empty response. Ensure the file contains the token and is served with HTTP 200.';
  if (!m.includes('traceback') && !m.includes('at line') && raw.length < 200) return raw;
  return 'HTTP file verification failed. Check that the file is accessible at the correct HTTPS URL and try again.';
}

export function HttpFileVerificationMethod({
  challenge, onVerify, working, actionError, actionMessage,
  lastChecked, onSwitchMethod, onRegenerate,
}: Props) {
  // Display-only HTTPS URL shown for user guidance; the backend verifier connects directly to host IP.
  const displayUrl = `https://${challenge.canonical_host}/.well-known/ptk-challenge/${challenge.id}`;
  const lastError  = challenge.error_message ? translateHttpError(challenge.error_message) : null;

  const steps: React.ReactNode[] = [
    <>
      <strong>Access your web server</strong> — log in to the hosting panel or server where <code className="ovp-inline-code">{safeText(challenge.canonical_host)}</code> is hosted.
    </>,
    <>
      <strong>Create a plain-text file</strong> with no file extension. The file must contain exactly the token value shown in the verification file panel — no extra spaces, newlines, or encoding.
    </>,
    <>
      <strong>Upload the file</strong> to the exact HTTPS path shown in the verification file panel. The URL must be publicly reachable — no login required, no redirects.
    </>,
    <>
      Click <strong>Check Verification</strong>. The server must return <strong>HTTP 200</strong> with the exact token as the response body.
    </>,
  ];

  return (
    <>
      <OwnershipStepsCard
        index={2}
        icon={<ListChecks size={18} />}
        steps={steps}
        tip={<>The file must contain <strong>only the token value</strong> — no HTML, no BOM, no trailing newline. Content-type <code className="ovp-inline-code">text/plain</code> is recommended.</>}
      />

      <OwnershipCard index={3} title="Verification file" chip="HTTP" icon={<FileText size={18} />}>
        <OwnershipCopyField
          label="HTTPS file URL"
          value={displayUrl}
          ariaLabel="Copy verification file URL"
          toastLabel="file URL"
          help={
            <p className="ovp-help">
              Place the file at this path on your server. Most platforms use a <code className="ovp-inline-code">.well-known/</code> directory in the web root.
            </p>
          }
        />

        {challenge.token_secret ? (
          <OwnershipCopyField label="File contents (exact token)" value={challenge.token_secret} ariaLabel="Copy token value" toastLabel="token" />
        ) : (
          <OwnershipTokenLost label="File contents (exact token)" working={working} onRegenerate={onRegenerate} />
        )}

        <OwnershipNotes
          lastError={lastError}
          actionError={actionError}
          actionMessage={actionMessage}
          switchHint={challenge.attempts >= 3 && onSwitchMethod ? { label: 'Switch to DNS TXT verification →', onSwitch: onSwitchMethod } : null}
        />

        <OwnershipVerifyFooter onVerify={onVerify} working={working} lastChecked={lastChecked} />
      </OwnershipCard>
    </>
  );
}
