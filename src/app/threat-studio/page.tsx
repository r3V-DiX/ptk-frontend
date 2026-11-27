'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Plus, ArrowRight, Layers, Link2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useThreatModels } from '@/features/threat-studio/api/useThreatModels';
import { CreateThreatModelWizard } from '@/features/threat-studio/components/CreateThreatModelWizard';
import { canCreate } from '@/features/threat-studio/utils/roleHelpers';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '@/features/threat-studio/constants/theme';

export default function ThreatStudioHubPage() {
  const router = useRouter();
  const { orgRole, isPlatformAdmin } = useAuth();
  const viewer = !canCreate(orgRole, isPlatformAdmin);
  const { data, isLoading } = useThreatModels();
  const [showWizard, setShowWizard] = useState(false);

  const models = data?.items || [];

  return (
    <div className={`${TS_SURFACES.pageBg} min-h-screen p-6`}>
      <div className="mx-auto max-w-[1200px] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className={TS_TYPOGRAPHY.pageTitle}>Threat Studio</h1>
            <p className={TS_TYPOGRAPHY.body}>
              Continuous, evidence-backed architecture threat modeling &amp; pentest verification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => !viewer && setShowWizard(true)}
            disabled={viewer}
            title={viewer ? 'Viewers cannot create threat models' : undefined}
            className={`${TS_BUTTONS.primary} ${viewer ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Plus className="size-4" />
            New Threat Model
          </button>
        </div>

        <CreateThreatModelWizard
          open={showWizard}
          onClose={() => setShowWizard(false)}
          onCreated={({ id }) => {
            setShowWizard(false);
            router.push(`/threat-studio/${id}`);
          }}
        />

        <div className={`${TS_SURFACES.card} p-5`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className={TS_TYPOGRAPHY.sectionTitle}>Threat Models</h2>
            <span className={`${TS_TYPOGRAPHY.monoMetric} text-xs`}>
              {models.length} models
            </span>
          </div>

          {isLoading ? (
            <p className={TS_TYPOGRAPHY.body}>Loading threat models...</p>
          ) : models.length === 0 ? (
            <div className="py-12 text-center">
              <Shield className="mx-auto mb-3 size-10 text-[var(--text-muted)]" />
              <p className={TS_TYPOGRAPHY.body}>No threat models yet. Click &ldquo;New Threat Model&rdquo; to begin.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {models.map((m) => (
                <Link
                  key={m.id}
                  href={`/threat-studio/${m.id}`}
                  className={`${TS_SURFACES.elevated} flex items-center justify-between p-4 transition-all hover:-translate-y-px hover:border-[var(--accent-border)]`}
                >
                  <div className="flex items-center gap-3">
                    <Layers className="size-5 text-[var(--accent-primary-text)]" />
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{m.name}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        Archetype: <span className="font-mono">{m.archetype}</span> · v{m.current_version_num}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-[var(--text-muted)]" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
