// Path: src/app/dashboard/admin/admin-feature-access.tsx
'use client';
import React, { useState, useEffect, useCallback } from 'react';
import ptkClient from '@/lib/api/client';
import { AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';

interface UserFeatureRow {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  features_enabled: string[];
}

function FeatureToggle({ enabled, loading, onToggle }: { enabled: boolean; loading: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} disabled={loading}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '6px 14px', fontSize: 12, fontWeight: 500,
        borderRadius: 'var(--radius-md)',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.5 : 1, transition: 'all 0.15s',
        backgroundColor: enabled ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        border: `1px solid ${enabled ? 'var(--success-border)' : 'var(--border-default)'}`,
        color: enabled ? 'var(--status-success)' : 'var(--text-muted)',
      }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: enabled ? 'var(--status-success)' : 'var(--border-default)', transition: 'background-color 0.15s' }} />
      {enabled ? 'Enabled' : 'Disabled'}
    </button>
  );
}

const thStyle: React.CSSProperties = {
  padding: '12px 16px', fontSize: 11, fontWeight: 600,
  letterSpacing: '0.05em', textTransform: 'uppercase',
  color: 'var(--text-muted)', textAlign: 'left',
  borderBottom: '1px solid var(--border-default)',
  backgroundColor: 'var(--bg-elevated)',
};

const tdStyle: React.CSSProperties = {
  padding: '14px 16px', fontSize: 13,
  color: 'var(--text-secondary)',
  borderBottom: '1px solid var(--border-subtle)',
  verticalAlign: 'middle',
};

export function FeatureAccessSection({ users }: { users: AdminUser[] }) {
  const [rows, setRows] = useState<UserFeatureRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchFeatures = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await ptkClient.get('/api/v1/admin/users/');
      const data = res.data;
      setRows(Array.isArray(data) ? data : (data?.data ?? data?.users ?? []));
    } catch {
      setError('Failed to load feature access data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeatures(); }, [fetchFeatures]);

  const toggleFeature = async (userId: string, feature: string, currentFeatures: string[]) => {
    setToggling(`${userId}-${feature}`);
    try {
      if (currentFeatures.includes(feature)) {
        await ptkClient.delete(`/api/v1/admin/users/${userId}/features/${feature}`);
      } else {
        await ptkClient.post(`/api/v1/admin/users/${userId}/features`, { features: [...currentFeatures, feature] });
      }
      await fetchFeatures();
    } catch {
      setError('Failed to update feature.');
    } finally {
      setToggling(null);
    }
  };

  const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' };

  if (loading) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
      </div>
      <div className="flex items-center justify-center py-12 gap-3">
        <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent-primary)' }} />
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading feature data...</span>
      </div>
    </div>
  );

  if (error && rows.length === 0) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
      </div>
      <div className="flex flex-col items-center justify-center py-12 gap-2">
        <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
        <button onClick={fetchFeatures} className="text-sm px-4 py-1.5 rounded-md font-medium"
          style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)' }}>Retry</button>
      </div>
    </div>
  );

  return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Control per-user access to premium modules</p>
        </div>
      </div>
      {error && (
        <div className="px-6 py-2" style={{ backgroundColor: 'var(--status-error-bg)', borderBottom: '1px solid var(--danger-border)' }}>
          <span className="text-sm" style={{ color: 'var(--danger)' }}>{error}</span>
        </div>
      )}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={thStyle}>User</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Clients</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Engagements</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Report Wizard</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Report Builder</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => {
            const featureRow = rows.find(r => r.user_id === u.id);
            const featuresEnabled = featureRow?.features_enabled ?? [];
            return (
              <tr key={u.id}>
                <td style={tdStyle}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{getAdminUserFullName(u)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{u.email}</div>
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle enabled={featuresEnabled.includes('clients')} loading={toggling === `${u.id}-clients`}
                    onToggle={() => toggleFeature(u.id, 'clients', featuresEnabled)} />
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle enabled={featuresEnabled.includes('engagements')} loading={toggling === `${u.id}-engagements`}
                    onToggle={() => toggleFeature(u.id, 'engagements', featuresEnabled)} />
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle enabled={featuresEnabled.includes('report_wizard')} loading={toggling === `${u.id}-report_wizard`}
                    onToggle={() => toggleFeature(u.id, 'report_wizard', featuresEnabled)} />
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle enabled={featuresEnabled.includes('report_builder')} loading={toggling === `${u.id}-report_builder`}
                    onToggle={() => toggleFeature(u.id, 'report_builder', featuresEnabled)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
