'use client';

import { useState, useCallback, useEffect } from 'react';
import { FloppyDisk, Globe, Tag, FileText, Buildings, Check, ArrowCounterClockwise } from '@phosphor-icons/react';
import { orgService, type Org } from '../services/org.service';
import { useToast } from '@/contexts/toast-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

// ─── Shared primitives ────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        marginBottom: 16,
      }}
    >
      {children}
    </div>
  );
}

function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div
      style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--border-subtle)',
        background: 'var(--bg-elevated)',
      }}
    >
      <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
        {title}
      </p>
      {description && <p style={{ margin: '3px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{description}</p>}
    </div>
  );
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>;
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className="org-field-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>{children}</div>;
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
      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          fontSize: 11,
          fontWeight: 600,
          color: 'var(--text-secondary)',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {icon && <span style={{ color: 'var(--text-muted)' }}>{icon}</span>}
        {label}
      </label>
      {children}
      {hint && <p style={{ margin: '5px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{hint}</p>}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  disabled,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      style={{
        width: '100%',
        boxSizing: 'border-box',
        padding: '9px 12px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-default)',
        background: disabled ? 'var(--bg-elevated)' : 'var(--bg-input)',
        color: disabled ? 'var(--text-muted)' : 'var(--text-primary)',
        fontSize: 13,
        fontFamily: 'var(--font-sans)',
        outline: 'none',
        transition: 'border-color var(--transition-fast)',
      }}
      onFocus={(e) => {
        (e.target as HTMLInputElement).style.borderColor = 'var(--accent-primary)';
      }}
      onBlur={(e) => {
        (e.target as HTMLInputElement).style.borderColor = 'var(--border-default)';
      }}
    />
  );
}

function ReadRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        gap: 16,
        padding: '11px 0',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <span
        style={{
          width: 100,
          flexShrink: 0,
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--text-muted)',
        }}
      >
        {label}
      </span>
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
  const [name, setName] = useState(org.name);
  const [description, setDescription] = useState(org.description ?? '');
  const [website, setWebsite] = useState(org.website ?? '');
  const [industry, setIndustry] = useState(org.industry ?? '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const dirty =
    name !== org.name ||
    description !== (org.description ?? '') ||
    website !== (org.website ?? '') ||
    industry !== (org.industry ?? '');

  const discard = () => {
    setName(org.name);
    setDescription(org.description ?? '');
    setWebsite(org.website ?? '');
    setIndustry(org.industry ?? '');
    setErr(null);
    toast.info('Changes discarded');
  };

  const save = useCallback(async () => {
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const updated = await orgService.updateOrg(org.id, {
        name: name.trim(),
        description,
        website,
        industry,
      });
      onUpdated(updated);
      toast.success('Organization updated successfully');
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      setErr(ee?.error?.detail ?? ee?.message ?? 'Failed to update organization');
    } finally {
      setSaving(false);
    }
  }, [org.id, name, description, website, industry, onUpdated, toast]);

  // Keyboard shortcut: Cmd+S or Ctrl+S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (dirty && !saving && name.trim()) {
          save();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dirty, saving, name, save]);

  return (
    <>
      {err && (
        <div
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--sev-high-bg)',
            border: '1px solid var(--sev-high-border)',
            color: 'var(--sev-high-text)',
            fontSize: 12,
          }}
        >
          {err}
        </div>
      )}

      <Card>
        <CardHeader title="Organization Profile" description="Public branding, name, and industry classification" />
        <FieldGroup>
          <FieldRow>
            <Field label="Organization Name" icon={<Buildings size={13} />}>
              <TextInput value={name} onChange={setName} placeholder="Acme Security" disabled={saving} />
            </Field>
            <Field label="Industry Sector" icon={<Tag size={13} />}>
              <TextInput value={industry} onChange={setIndustry} placeholder="Fintech, Healthcare, Defense…" disabled={saving} />
            </Field>
          </FieldRow>
          <Field label="Description" icon={<FileText size={13} />}>
            <TextInput value={description} onChange={setDescription} placeholder="Brief summary of organization security scope" disabled={saving} />
          </Field>
          <Field label="Official Website" icon={<Globe size={13} />} hint="Referenced in generated pentest reports and client deliverables">
            <TextInput type="url" value={website} onChange={setWebsite} placeholder="https://acmesecurity.com" disabled={saving} />
          </Field>
        </FieldGroup>
      </Card>

      <Card>
        <CardHeader title="Platform Identifiers & Metadata" description="Managed server identifiers and active subscription tier" />
        <div style={{ padding: '4px 20px 8px' }}>
          <ReadRow label="Slug" value={org.slug} mono />
          <ReadRow label="Plan" value={policy?.plan?.name || org.plan.toUpperCase()} />
          <ReadRow label="Active Members" value={String(org.member_count ?? 1)} />
          <ReadRow label="Workspace ID" value={org.id} mono />
        </div>
      </Card>

      {/* Floating Unsaved Changes Dock */}
      {dirty && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 28,
            zIndex: 50,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-pill)',
            padding: '8px 14px 8px 18px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            animation: 'ptk-fade-in 0.2s ease-out',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
            Unsaved changes
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={discard}
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'transparent',
                border: '1px solid var(--border-default)',
                color: 'var(--text-secondary)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <ArrowCounterClockwise size={12} />
              Discard
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || !name.trim()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 16px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--accent-primary)',
                border: 'none',
                color: 'var(--text-inverse)',
                fontSize: 12,
                fontWeight: 600,
                cursor: saving ? 'wait' : 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
            >
              {saving ? (
                <>
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.3)',
                      borderTopColor: '#fff',
                      animation: 'ptk-spin 0.7s linear infinite',
                      display: 'inline-block',
                    }}
                  />
                  Saving…
                </>
              ) : (
                <>
                  <FloppyDisk size={13} weight="bold" />
                  Save Changes <span style={{ opacity: 0.7, fontSize: 10 }}>⌘S</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 640px) {
          .org-field-row { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}

// ─── Read-only view ───────────────────────────────────────────────────────────

function ReadView({ org }: { org: Org }) {
  const { data: policy } = useOrganizationPolicy(org.id);
  return (
    <Card>
      <CardHeader title="Organization Details" description="View-only mode — administrator permissions required to modify" />
      <div style={{ padding: '4px 20px 12px' }}>
        <ReadRow label="Name" value={org.name} />
        <ReadRow label="Slug" value={org.slug} mono />
        <ReadRow label="Plan" value={policy?.plan?.name || org.plan.toUpperCase()} />
        <ReadRow label="Industry" value={org.industry ?? ''} />
        <ReadRow label="Website" value={org.website ?? ''} />
        <ReadRow label="Description" value={org.description ?? ''} />
        <ReadRow label="Active Members" value={String(org.member_count ?? 1)} />
      </div>
    </Card>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgGeneralTab({
  org,
  myRole,
  onUpdated,
}: {
  org: Org;
  myRole: string;
  onUpdated: (u: Org) => void;
}) {
  return myRole === 'owner' || myRole === 'admin' ? (
    <EditForm org={org} onUpdated={onUpdated} />
  ) : (
    <ReadView org={org} />
  );
}

export default OrgGeneralTab;
