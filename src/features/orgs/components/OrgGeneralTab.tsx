'use client';

import { useState, useCallback } from 'react';
import { Save, Globe, Tag, FileText, Building2, Lock } from 'lucide-react';
import { orgService, type Org } from '../services/org.service';
import { useToast } from '@/contexts/toast-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

// ─── Shared primitives ────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)', overflow: 'hidden',
      marginBottom: 16,
    }}>
      {children}
    </div>
  );
}

function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div style={{
      padding: '16px 20px 14px',
      borderBottom: '1px solid var(--border-subtle)',
      background: 'var(--bg-elevated)',
    }}>
      <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</p>
      {description && <p style={{ margin: '3px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{description}</p>}
    </div>
  );
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>;
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>{children}</div>;
}

interface FieldProps {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}
function Field({ label, hint, icon, children }: FieldProps) {
  return (
    <div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {icon && <span style={{ color: 'var(--text-muted)', opacity: 0.7 }}>{icon}</span>}
        {label}
      </label>
      {children}
      {hint && <p style={{ margin: '5px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{hint}</p>}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, disabled, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; disabled?: boolean; type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      style={{
        width: '100%', boxSizing: 'border-box',
        padding: '8px 11px', borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-default)',
        background: disabled ? 'var(--bg-elevated)' : 'var(--bg-card)',
        color: disabled ? 'var(--text-muted)' : 'var(--text-primary)',
        fontSize: 13, fontFamily: 'var(--font-sans)',
        outline: 'none', transition: 'border-color 0.12s',
      }}
      onFocus={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--accent-primary)'; }}
      onBlur={e  => { (e.target as HTMLInputElement).style.borderColor = 'var(--border-default)'; }}
    />
  );
}

function ReadRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
      <span style={{ width: 96, flexShrink: 0, fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)' }}>
        {value || '—'}
      </span>
    </div>
  );
}

// ─── Edit form ────────────────────────────────────────────────────────────────

function EditForm({ org, onUpdated }: { org: Org; onUpdated: (u: Org) => void }) {
  const toast = useToast();
  const { data: policy } = useOrganizationPolicy(org.id);
  const [name,        setName]        = useState(org.name);
  const [description, setDescription] = useState(org.description ?? '');
  const [website,     setWebsite]     = useState(org.website     ?? '');
  const [industry,    setIndustry]    = useState(org.industry    ?? '');
  const [saving,      setSaving]      = useState(false);
  const [err,         setErr]         = useState<string | null>(null);

  const dirty = name !== org.name || description !== (org.description ?? '') ||
                website !== (org.website ?? '') || industry !== (org.industry ?? '');

  const save = useCallback(async () => {
    if (!name.trim()) return;
    setSaving(true); setErr(null);
    try {
      const updated = await orgService.updateOrg(org.id, { name: name.trim(), description, website, industry });
      onUpdated(updated);
      toast.success('Organization updated');
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      setErr(ee?.error?.detail ?? ee?.message ?? 'Failed to update organization');
    } finally { setSaving(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, name, description, website, industry, onUpdated]);

  return (
    <>
      {err && (
        <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontSize: 12 }}>
          {err}
        </div>
      )}

      <Card>
        <CardHeader title="Basic information" description="Name, industry, and a short description" />
        <FieldGroup>
          <FieldRow>
            <Field label="Organization name" icon={<Building2 size={11} />}>
              <TextInput value={name} onChange={setName} placeholder="Acme Security" disabled={saving} />
            </Field>
            <Field label="Industry" icon={<Tag size={11} />}>
              <TextInput value={industry} onChange={setIndustry} placeholder="Security, Finance, Healthcare…" disabled={saving} />
            </Field>
          </FieldRow>
          <Field label="Description" icon={<FileText size={11} />}>
            <TextInput value={description} onChange={setDescription} placeholder="What does this organization do?" disabled={saving} />
          </Field>
          <Field label="Website" icon={<Globe size={11} />} hint="Used in reports and client-facing materials">
            <TextInput type="url" value={website} onChange={setWebsite} placeholder="https://example.com" disabled={saving} />
          </Field>
        </FieldGroup>
      </Card>

      <Card>
        <CardHeader title="Read-only fields" description="Managed by the platform — contact support to change" />
        <div style={{ padding: '4px 20px 8px' }}>
          <ReadRow label="Slug"    value={org.slug}            mono />
          <ReadRow label="Plan"    value={policy?.plan?.name || org.plan.toUpperCase()} />
          <ReadRow label="Members" value={String(org.member_count ?? 1)} />
          <ReadRow label="ID"      value={org.id}              mono />
        </div>
      </Card>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={save}
          disabled={saving || !dirty || !name.trim()}
          style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '9px 20px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--accent-primary)',
            background: saving || !dirty || !name.trim() ? 'var(--bg-elevated)' : 'var(--accent-primary)',
            color: saving || !dirty || !name.trim() ? 'var(--text-muted)' : 'var(--text-inverse)',
            fontSize: 13, fontWeight: 600, cursor: saving || !dirty ? 'not-allowed' : 'pointer',
            fontFamily: 'var(--font-sans)', transition: 'opacity 0.12s',
            opacity: saving || !dirty ? 0.6 : 1,
          }}
          onMouseEnter={e => { if (!saving && dirty) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = saving || !dirty ? '0.6' : '1'; }}
        >
          {saving
            ? <><span style={{ width: 11, height: 11, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block' }} /> Saving…</>
            : <><Save size={13} strokeWidth={1.5} /> Save changes</>
          }
        </button>
      </div>
    </>
  );
}

// ─── Read-only view ───────────────────────────────────────────────────────────

function ReadView({ org }: { org: Org }) {
  const { data: policy } = useOrganizationPolicy(org.id);
  return (
    <Card>
      <CardHeader title="Organization details" />
      <div style={{ padding: '4px 20px 12px' }}>
        <ReadRow label="Name"        value={org.name} />
        <ReadRow label="Slug"        value={org.slug}            mono />
        <ReadRow label="Plan"        value={policy?.plan?.name || org.plan.toUpperCase()} />
        <ReadRow label="Industry"    value={org.industry    ?? ''} />
        <ReadRow label="Website"     value={org.website     ?? ''} />
        <ReadRow label="Description" value={org.description ?? ''} />
        <ReadRow label="Members"     value={String(org.member_count ?? 1)} />
      </div>
    </Card>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgGeneralTab({ org, myRole, onUpdated }: { org: Org; myRole: string; onUpdated: (u: Org) => void }) {
  return (myRole === 'owner' || myRole === 'admin')
    ? <EditForm org={org} onUpdated={onUpdated} />
    : <ReadView org={org} />;
}
