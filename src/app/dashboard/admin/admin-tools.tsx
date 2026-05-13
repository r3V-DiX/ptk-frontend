// Path: src/app/dashboard/admin/admin-tools.tsx
'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Wrench } from 'lucide-react';
import ptkClient from '@/lib/api/client';

interface AdminTool {
  tool_id: string;
  is_enabled: boolean;
  is_healthy: boolean;
  binary_path_override: string | null;
  last_run_at: string | null;
  last_error: string | null;
  run_count: number;
  updated_at: string;
}

function relativeTime(iso: string | null): string {
  if (!iso) return 'Never';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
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

function ToolStatusPill({ enabled, loading, onToggle }: { enabled: boolean; loading: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} disabled={loading}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '4px 10px', fontSize: 11, fontWeight: 600,
        borderRadius: 'var(--radius-pill)',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.5 : 1, transition: 'all 0.15s',
        backgroundColor: enabled ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        border: `1px solid ${enabled ? 'var(--success-border)' : 'var(--border-default)'}`,
        color: enabled ? 'var(--status-success)' : 'var(--text-muted)',
      }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: enabled ? 'var(--status-success)' : 'var(--border-strong)' }} />
      {enabled ? 'Enabled' : 'Disabled'}
    </button>
  );
}

function HealthDot({ healthy, lastError }: { healthy: boolean; lastError: string | null }) {
  return (
    <span title={!healthy && lastError ? lastError : undefined}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        fontSize: 12, color: healthy ? 'var(--status-success)' : 'var(--danger)',
        cursor: !healthy && lastError ? 'help' : 'default',
      }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: healthy ? 'var(--status-success)' : 'var(--danger)', flexShrink: 0 }} />
      {healthy ? 'Healthy' : 'Unhealthy'}
    </span>
  );
}

export function ToolsSection() {
  const [tools, setTools] = useState<AdminTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; msg: string }>>({});

  const fetchTools = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await ptkClient.get('/api/v1/admin/tools/');
      const data = res.data;
      setTools(Array.isArray(data) ? data : (data?.items ?? []));
    } catch {
      setError('Failed to load tools.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTools(); }, [fetchTools]);

  const toggleTool = async (toolId: string, current: boolean) => {
    setToggling(toolId);
    try {
      await ptkClient.patch(`/api/v1/admin/tools/${toolId}`, { is_enabled: !current });
      setTools(prev => prev.map(t => t.tool_id === toolId ? { ...t, is_enabled: !current } : t));
    } catch {
      // no-op — leave previous state
    } finally {
      setToggling(null);
    }
  };

  const testTool = async (toolId: string) => {
    setTesting(toolId);
    setTestResults(prev => { const n = { ...prev }; delete n[toolId]; return n; });
    try {
      await ptkClient.post(`/api/v1/admin/tools/${toolId}/test`);
      setTestResults(prev => ({ ...prev, [toolId]: { ok: true, msg: 'Healthy ✓' } }));
    } catch (e: any) {
      const msg = e?.message || e?.error?.detail || 'Test failed';
      setTestResults(prev => ({ ...prev, [toolId]: { ok: false, msg } }));
    } finally {
      setTesting(null);
    }
  };

  const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' };

  if (loading) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Tools</span>
      </div>
      <div className="p-6 space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="skeleton h-10 rounded-md" />
        ))}
      </div>
    </div>
  );

  if (error) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Tools</span>
      </div>
      <div className="flex flex-col items-center justify-center py-12 gap-2">
        <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
        <button onClick={fetchTools} className="text-sm px-4 py-1.5 rounded-md font-medium"
          style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)' }}>Retry</button>
      </div>
    </div>
  );

  return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div className="flex items-center gap-2.5">
          <Wrench size={16} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Tools</span>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Manage scanner tool availability and health</p>
          </div>
        </div>
        <button onClick={fetchTools}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium"
          style={{ color: 'var(--text-muted)', border: '1px solid var(--border-default)', backgroundColor: 'transparent', transition: 'all 0.15s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.backgroundColor = 'transparent'; }}>
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {tools.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No tools registered.</p>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={thStyle}>Tool</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Health</th>
              <th style={thStyle}>Last Run</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Runs</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tools.map((tool, i) => (
              <tr key={tool.tool_id}>
                <td style={{ ...tdStyle, borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {tool.tool_id}
                    </span>
                    {tool.binary_path_override && (
                      <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', color: 'var(--accent-primary)' }}>
                        custom path
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ ...tdStyle, borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <ToolStatusPill enabled={tool.is_enabled} loading={toggling === tool.tool_id}
                    onToggle={() => toggleTool(tool.tool_id, tool.is_enabled)} />
                </td>
                <td style={{ ...tdStyle, borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <HealthDot healthy={tool.is_healthy} lastError={tool.last_error} />
                </td>
                <td style={{ ...tdStyle, borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <span style={{ fontSize: 12 }}>{relativeTime(tool.last_run_at)}</span>
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{tool.run_count}</span>
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', borderBottom: i < tools.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                    {testResults[tool.tool_id] && (
                      <span style={{ fontSize: 11, fontWeight: 500, color: testResults[tool.tool_id].ok ? 'var(--status-success)' : 'var(--danger)' }}>
                        {testResults[tool.tool_id].msg}
                      </span>
                    )}
                    <button onClick={() => testTool(tool.tool_id)} disabled={testing === tool.tool_id}
                      className="px-3 py-1.5 rounded-md text-xs font-medium"
                      style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)', cursor: testing === tool.tool_id ? 'not-allowed' : 'pointer', opacity: testing === tool.tool_id ? 0.5 : 1, transition: 'all 0.15s', whiteSpace: 'nowrap' }}>
                      {testing === tool.tool_id ? 'Testing…' : 'Test'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
