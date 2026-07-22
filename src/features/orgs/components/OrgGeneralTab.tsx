'use client';
// src/features/orgs/components/OrgGeneralTab.tsx

import { useState, useCallback } from 'react';
import { Building2 } from 'lucide-react';
import {
  Button, Input, FormSection, FormGrid, Alert, MonoBadge,
} from '@/components/ui/design-system';
import { orgService, type Org } from '../services/org.service';
import { useToast } from '@/contexts/toast-context';

// ─── Read-only field row ──────────────────────────────────────────────────────

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'baseline', gap: 16,
      padding: '11px 0',
      borderBottom: '1px solid var(--border-subtle)',
    }}>
      <span style={{
        fontSize: 11, fontWeight: 500, textTransform: 'uppercase',
        letterSpacing: '0.06em', color: 'var(--text-muted)',
        width: 88, flexShrink: 0,
      }}>
        {label}
      </span>
      {mono
        ? <MonoBadge color="muted">{value || '—'}</MonoBadge>
        : <span style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.4 }}>{value || '—'}</span>
      }
    </div>
  );
}

// ─── Edit form (owner / admin) ────────────────────────────────────────────────

function EditForm({ org, onUpdated }: { org: Org; onUpdated: (updated: Org) => void }) {
  const toast = useToast();
  const [name,        setName]        = useState(org.name);
  const [description, setDescription] = useState(org.description ?? '');
  const [website,     setWebsite]     = useState(org.website     ?? '');
  const [industry,    setIndustry]    = useState(org.industry    ?? '');
  const [saving,      setSaving]      = useState(false);
  const [err,         setErr]         = useState<string | null>(null);

  const dirty =
    name        !== org.name              ||
    description !== (org.description ?? '') ||
    website     !== (org.website     ?? '') ||
    industry    !== (org.industry    ?? '');

  const save = useCallback(async () => {
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const updated = await orgService.updateOrg(org.id, {
        name: name.trim(), description, website, industry,
      });
      onUpdated(updated);
      toast.success('Organization updated');
    } catch (e: unknown) {
      const msg = (e as { detail?: string })?.detail ?? 'Failed to update organization';
      setErr(msg);
    } finally {
      setSaving(false);
    }
  }, [org.id, name, description, website, industry, onUpdated, toast]);

  return (
    <>
      {err && <div style={{ marginBottom: 16 }}><Alert variant="error">{err}</Alert></div>}

      <FormSection title="Basic information">
        <FormGrid cols={2}>
          <Input
            label="Organization name"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Acme Security"
            disabled={saving}
          />
          <Input
            label="Industry"
            value={industry}
            onChange={e => setIndustry(e.target.value)}
            placeholder="Security, Finance, Healthcare…"
            disabled={saving}
          />
        </FormGrid>
        <Input
          label="Description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="What does this organization do?"
          disabled={saving}
        />
        <Input
          label="Website"
          type="url"
          value={website}
          onChange={e => setWebsite(e.target.value)}
          placeholder="https://example.com"
          disabled={saving}
        />
      </FormSection>

      <FormSection title="Read-only">
        <div style={{ padding: '0 0 4px' }}>
          <InfoRow label="Slug"  value={org.slug} mono />
          <InfoRow label="Plan"  value={org.plan} />
          <div style={{ padding: '11px 0', display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', width: 88, flexShrink: 0 }}>
              Members
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>
              {org.member_count ?? 1}
            </span>
          </div>
        </div>
      </FormSection>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
        <Button
          variant="primary"
          onClick={save}
          disabled={saving || !dirty || !name.trim()}
          loading={saving}
          icon={<Building2 size={13} strokeWidth={1.5} />}
        >
          Save changes
        </Button>
      </div>
    </>
  );
}

// ─── Read-only view (analyst / viewer) ───────────────────────────────────────

function ReadView({ org }: { org: Org }) {
  return (
    <FormSection title="Organization details">
      <div>
        <InfoRow label="Name"        value={org.name} />
        <InfoRow label="Slug"        value={org.slug}        mono />
        <InfoRow label="Plan"        value={org.plan} />
        <InfoRow label="Industry"    value={org.industry    ?? ''} />
        <InfoRow label="Website"     value={org.website     ?? ''} />
        <InfoRow label="Description" value={org.description ?? ''} />
        <InfoRow label="Members"     value={String(org.member_count ?? 1)} />
      </div>
    </FormSection>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgGeneralTab({
  org, myRole, onUpdated,
}: { org: Org; myRole: string; onUpdated: (updated: Org) => void }) {
  const canEdit = myRole === 'owner' || myRole === 'admin';
  return canEdit ? <EditForm org={org} onUpdated={onUpdated} /> : <ReadView org={org} />;
}
