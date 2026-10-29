'use client';
// src/features/targets/components/DnsTxtVerificationMethod.tsx
// DNS TXT challenge view — "Setup steps" + "DNS record" cards (rendered as two grid children).

import React from 'react';
import { ListChecks, Server } from 'lucide-react';
import type { OwnershipChallenge } from '../services/targets.service';
import { OwnershipCard, OwnershipCopyChip, OwnershipCopyField, OwnershipNotes, OwnershipStepsCard, OwnershipTokenLost, OwnershipVerifyFooter, ProviderChips } from './OwnershipCardParts';

interface Props {
  challenge: OwnershipChallenge;
  onVerify: () => void;
  working: boolean;
  actionError: string | null;
  actionMessage: string | null;
  targetHost: string;
  lastChecked?: Date | null;
  onSwitchMethod?: () => void;
  onRegenerate?: () => void;
}

const PROVIDERS = ['Cloudflare', 'GoDaddy', 'Namecheap', 'AWS Route 53', 'Google Domains', 'Hover'];

function escapeRegExp(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

export function DnsTxtVerificationMethod({ challenge, onVerify, working, actionError, actionMessage, targetHost, lastChecked, onSwitchMethod, onRegenerate }: Props) {
  const recordValue = challenge.token_secret ? `ptk-verification=${challenge.token_secret}` : '';

  const shortName = challenge.expected_record_name
    ? challenge.expected_record_name.replace(new RegExp('\\.?' + escapeRegExp(targetHost) + '$'), '')
    : '';

  const steps: React.ReactNode[] = [
    <>
      <strong>Log in to your DNS provider</strong> — this is where your domain&apos;s DNS records are managed. Common providers:
      <ProviderChips names={PROVIDERS} />
    </>,
    <>
      <strong>Add a new TXT record.</strong> In the record type dropdown, select <span className="ovp-inline-code">TXT</span>. Fill in the record name and value shown in the DNS record panel.
    </>,
    <>
      <strong>Wait for DNS propagation</strong> — this typically takes 5–15 minutes, but can take up to 2 hours depending on your provider.
    </>,
    <>Click <strong>Check Verification</strong> once the record is live.</>,
  ];

  return (
    <>
      <OwnershipStepsCard
        index={2}
        icon={<ListChecks size={18} />}
        steps={steps}
        tip={<><strong>Tip:</strong> Set TTL to <strong>300</strong> (5 minutes) or the minimum your provider allows — this speeds up propagation.</>}
      />

      <OwnershipCard index={3} title="DNS record" chip="TXT" icon={<Server size={18} />}>
        <div className="ovp-field">
          <span className="ovp-label">Record type</span>
          <div className="ovp-type-row">
            <span className="ovp-type-chip">TXT</span>
            <span className="ovp-hint">Select &quot;TXT&quot; in the record type dropdown</span>
          </div>
        </div>

        <OwnershipCopyField
          label="Record name"
          value={challenge.expected_record_name}
          ariaLabel="Copy record name"
          toastLabel="record name"
          help={shortName && shortName !== challenge.expected_record_name ? (
            <p className="ovp-help">
              <strong>Cloudflare, GoDaddy, Namecheap</strong> and most registrars auto-append your domain — if yours does this, enter only:{' '}
              <OwnershipCopyChip value={shortName} toastLabel="short record name" />
            </p>
          ) : undefined}
        />

        {challenge.token_secret ? (
          <OwnershipCopyField label="Record value" value={recordValue} ariaLabel="Copy record value" toastLabel="record value" />
        ) : (
          <OwnershipTokenLost label="Record value" working={working} onRegenerate={onRegenerate} />
        )}

        <OwnershipNotes
          actionError={actionError}
          actionMessage={actionMessage}
          switchHint={challenge.attempts >= 3 && onSwitchMethod ? { label: 'Switch to HTTP File verification →', onSwitch: onSwitchMethod } : null}
        />

        <OwnershipVerifyFooter onVerify={onVerify} working={working} lastChecked={lastChecked} />
      </OwnershipCard>
    </>
  );
}
