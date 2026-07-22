'use client';
// src/features/orgs/components/OrgSettingsPage.tsx
// Orchestrator — fetches the active org and renders the correct tab.

import { useState, useEffect, useCallback } from 'react';
import { Building2, Users, AlertTriangle } from 'lucide-react';
import { PageHeader, Spinner, Alert, MonoBadge } from '@/components/ui/design-system';
import { orgService, type Org } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { OrgGeneralTab } from './OrgGeneralTab';
import { OrgMembersTab } from './OrgMembersTab';
import { OrgDangerTab  } from './OrgDangerTab';

// ─── Tab bar ──────────────────────────────────────────────────────────────────

type Tab = 'general' | 'members' | 'danger';

const TAB_CONFIG: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'general', label: 'General',      icon: <Building2    size={14} strokeWidth={1.5} /> },
  { id: 'members', label: 'Members',      icon: <Users        size={14} strokeWidth={1.5} /> },
  { id: 'danger',  label: 'Danger zone',  icon: <AlertTriangle size={14} strokeWidth={1.5} /> },
];

function TabBar({
  active, onChange, myRole,
}: { active: Tab; onChange: (t: Tab) => void; myRole: string }) {
  const isPrivileged = myRole === 'owner' || myRole === 'admin';
  const tabs = TAB_CONFIG.filter(t => t.id !== 'danger' || isPrivileged);

  return (
    <div style={{
      display: 'flex', gap: 0,
      borderBottom: '1px solid var(--border-default)',
      marginBottom: 24,
    }}>
      {tabs.map(t => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '10px 16px',
              fontSize: 13, fontWeight: isActive ? 600 : 400,
              fontFamily: 'var(--font-sans)',
              background: 'none', border: 'none',
              borderBottom: isActive
                ? '2px solid var(--accent-primary)'
                : '2px solid transparent',
              color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              marginBottom: -1,
              transition: 'color 0.15s ease',
            }}
            onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
          >
            <span style={{
              display: 'flex',
              color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
            }}>
              {t.icon}
            </span>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Role badge (header display) ─────────────────────────────────────────────

function HeaderRoleBadge({ role }: { role: string }) {
  const colorMap: Record<string, string> = {
    owner:   'var(--warning-text)',
    admin:   'var(--accent-primary-text)',
    analyst: 'var(--text-secondary)',
    viewer:  'var(--text-muted)',
  };
  const bgMap: Record<string, string> = {
    owner:   'var(--warning-dim)',
    admin:   'var(--accent-subtle)',
    analyst: 'var(--bg-elevated)',
    viewer:  'var(--bg-elevated)',
  };
  const borderMap: Record<string, string> = {
    owner:   'var(--warning-border)',
    admin:   'var(--accent-border)',
    analyst: 'var(--border-default)',
    viewer:  'var(--border-default)',
  };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '3px 9px', borderRadius: 4, fontSize: 11, fontWeight: 600,
      color: colorMap[role] ?? colorMap.viewer,
      background: bgMap[role] ?? bgMap.viewer,
      border: `1px solid ${borderMap[role] ?? borderMap.viewer}`,
      textTransform: 'capitalize',
    }}>
      {role}
    </span>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function OrgSettingsPage() {
  const [org,     setOrg]     = useState<Org | null>(null);
  const [myRole,  setMyRole]  = useState<string>('viewer');
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [tab,     setTab]     = useState<Tab>('general');

  const orgId = orgStore.getOrgId();

  const load = useCallback(async () => {
    if (!orgId) { setError('No active organization selected.'); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await orgService.getOrg(orgId);
      setOrg(data);
      setMyRole(data.my_role ?? 'viewer');
    } catch {
      setError('Failed to load organization details. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => { load(); }, [load]);

  const handleOrgGone = useCallback(() => {
    window.location.href = '/dashboard';
  }, []);

  // ── Loading state ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: 320, gap: 12, color: 'var(--text-muted)', fontSize: 13,
      }}>
        <Spinner size={18} />
        Loading organization…
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────

  if (error || !org) {
    return (
      <div style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
        <Alert variant="error">{error ?? 'Organization not found.'}</Alert>
      </div>
    );
  }

  // ── Page ───────────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 0 56px' }}>

      {/* Page header */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        gap: 16, marginBottom: 28,
        paddingBottom: 20, borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 44, height: 44,
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Building2 size={20} strokeWidth={1.5} color="var(--accent-primary)" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h1 style={{
                margin: 0, fontSize: 18, fontWeight: 700,
                color: 'var(--text-primary)', letterSpacing: '-0.025em',
                fontFamily: 'var(--font-sans)',
              }}>
                {org.name}
              </h1>
              <HeaderRoleBadge role={myRole} />
            </div>
            <p style={{
              margin: 0, fontSize: 12, color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              {org.description || 'No description set'}
              <span style={{ color: 'var(--border-strong)' }}>·</span>
              <MonoBadge color="muted">{org.slug}</MonoBadge>
              <span style={{ color: 'var(--border-strong)' }}>·</span>
              <span>{org.member_count ?? 1} member{(org.member_count ?? 1) !== 1 ? 's' : ''}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Tab navigation */}
      <TabBar active={tab} onChange={setTab} myRole={myRole} />

      {/* Tab content */}
      {tab === 'general' && (
        <OrgGeneralTab org={org} myRole={myRole} onUpdated={setOrg} />
      )}
      {tab === 'members' && (
        <OrgMembersTab org={org} myRole={myRole} />
      )}
      {tab === 'danger' && (myRole === 'owner' || myRole === 'admin') && (
        <OrgDangerTab org={org} myRole={myRole} onOrgGone={handleOrgGone} />
      )}
    </div>
  );
}

export default OrgSettingsPage;
