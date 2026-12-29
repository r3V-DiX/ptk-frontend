'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowRight, Layers } from 'lucide-react';
import { useThreatModels } from '@/features/threat-studio/api/useThreatModels';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '@/features/threat-studio/constants/theme';

interface ThreatStudioCardProps {
  targetId: string;
  host: string;
}

export function ThreatStudioCard({ targetId, host }: ThreatStudioCardProps) {
  const { data, isLoading } = useThreatModels();
  const models = (data?.items || []).filter((m: any) => m.target_id === targetId);
  const activeModel = models[0];

  return (
    <div className={`${TS_SURFACES.card} flex flex-col justify-between p-5`}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 text-[var(--accent-primary-text)]" />
            <h3 className={TS_TYPOGRAPHY.cardHeader}>Threat Studio &amp; DFD</h3>
          </div>
          <span className={TS_TYPOGRAPHY.eyebrow}>Architecture</span>
        </div>

        <p className={TS_TYPOGRAPHY.body}>
          Continuous, evidence-backed threat modeling, STRIDE analysis, and automated pentest
          verification for <span className="font-mono text-xs text-[var(--text-primary)]">{host}</span>.
        </p>

        {activeModel ? (
          <div className={`${TS_SURFACES.elevated} p-3 flex items-center justify-between text-xs`}>
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-[var(--accent-primary-text)]" />
              <div>
                <span className="font-semibold text-[var(--text-primary)]">{activeModel.name}</span>
                <span className="text-[var(--text-muted)] block text-[11px]">
                  Archetype: {activeModel.archetype} · v{activeModel.current_version_num}
                </span>
              </div>
            </div>
            <Link href={`/threat-studio/${activeModel.id}`} className={TS_BUTTONS.inlineLink}>
              Open Studio <ArrowRight className="size-3" />
            </Link>
          </div>
        ) : (
          <div className="text-xs text-[var(--text-muted)]">
            No architecture model generated yet for this target.
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
        <Link href="/threat-studio" className={TS_BUTTONS.inlineLink}>
          View all models
        </Link>
        <Link
          href={activeModel ? `/threat-studio/${activeModel.id}` : '/threat-studio'}
          className={TS_BUTTONS.primary}
        >
          {activeModel ? 'Open Threat Studio' : 'Create Threat Model'}
        </Link>
      </div>
    </div>
  );
}
