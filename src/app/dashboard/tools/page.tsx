'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, AlertTriangle, Wrench, Settings, Circle } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

interface ToolEntry {
  id: string;
  label: string;
  description: string;
  category: string;
  report_color: string;
  report_icon: string;
  has_options: boolean;
  enabled: boolean;
}

interface GroupedToolsData {
  categories: Record<string, ToolEntry[]>;
  total: number;
}

const CATEGORY_ORDER = [
  'Web Scanner',
  'Network',
  'Recon',
  'Email Security',
  'CMS',
];

function ToolCard({ tool }: { tool: ToolEntry }) {
  const optionCount = tool.has_options ? 1 : 0;

  return (
    <Link
      href={`/dashboard/tools/${tool.id}`}
      style={{
        display: 'flex', flexDirection: 'column', gap: 10,
        padding: 16, borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        textDecoration: 'none', cursor: 'pointer',
        transition: 'all var(--transition-fast)',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--accent-border)';
        e.currentTarget.style.background = 'color-mix(in srgb, var(--accent-primary) 3%, var(--bg-card))';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border-default)';
        e.currentTarget.style.background = 'var(--bg-card)';
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600,
          color: 'var(--text-primary)',
        }}>
          {tool.label}
        </span>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
          padding: '2px 8px', borderRadius: 'var(--radius-pill)',
          color: tool.enabled ? 'var(--status-success)' : 'var(--text-muted)',
          backgroundColor: tool.enabled ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        }}>
          <Circle
            size={6}
            fill={tool.enabled ? 'var(--status-success)' : 'var(--text-muted)'}
            color={tool.enabled ? 'var(--status-success)' : 'var(--text-muted)'}
          />
          {tool.enabled ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* Description */}
      <p style={{
        fontFamily: 'var(--font-sans)', fontSize: 12, lineHeight: 1.5,
        color: 'var(--text-muted)', margin: 0, flex: 1,
        overflow: 'hidden', display: '-webkit-box',
        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
      }}>
        {tool.description}
      </p>

      {/* Bottom row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)',
        }}>
          {tool.id}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {tool.has_options && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
              padding: '2px 7px', borderRadius: 'var(--radius-sm)',
              color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
            }}>
              <Settings size={9} />
              Config
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function CategorySection({ name, tools }: { name: string; tools: ToolEntry[] }) {
  const enabledCount = tools.filter(t => t.enabled).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Category header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600,
          textTransform: 'uppercase', letterSpacing: '0.06em',
          color: 'var(--text-muted)', whiteSpace: 'nowrap',
        }}>
          {name}
        </span>
        <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-default)' }} />
        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
          padding: '2px 8px', borderRadius: 'var(--radius-sm)',
          color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
        }}>
          {enabledCount}/{tools.length}
        </span>
      </div>

      {/* Tool cards grid */}
      <div style={{
        display: 'grid', gap: 12,
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      }}>
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
}

export default function ToolsPage() {
  const [data, setData] = useState<GroupedToolsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTools = () => {
    setLoading(prev => !data ? true : prev);
    setRefreshing(!!data);
    ptkClient
      .get<GroupedToolsData>('/api/v1/tools/grouped')
      .then(res => { setData(res.data); setError(null); })
      .catch(() => setError('Failed to load tools'))
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { fetchTools(); }, []);

  const orderedCategories: [string, ToolEntry[]][] = [];
  if (data) {
    for (const cat of CATEGORY_ORDER) {
      if (data.categories[cat]) orderedCategories.push([cat, data.categories[cat]]);
    }
    for (const cat of Object.keys(data.categories)) {
      if (!CATEGORY_ORDER.includes(cat)) orderedCategories.push([cat, data.categories[cat]]);
    }
  }

  const allTools = data ? Object.values(data.categories).flat() : [];
  const totalEnabled = allTools.filter(t => t.enabled).length;
  const totalConfigurable = allTools.filter(t => t.has_options).length;
  const categoryCount = data ? Object.keys(data.categories).length : 0;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 24,
      padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
            color: 'var(--text-primary)', margin: '0 0 4px 0',
          }}>
            Tools
          </h1>
          {data && (
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 13,
              color: 'var(--text-muted)', margin: 0,
            }}>
              {data.total} tools available &middot; {totalEnabled} active
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={fetchTools}
          disabled={refreshing}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 12px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            backgroundColor: 'transparent', cursor: 'pointer',
            color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', fontSize: 12,
            transition: 'all var(--transition-fast)',
            opacity: refreshing ? 0.5 : 1,
          }}
        >
          <RefreshCw size={13} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Refresh
        </button>
      </div>

      {/* Stats strip */}
      {data && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 0,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
        }}>
          {[
            { label: 'Total Tools', value: data.total, color: 'var(--text-primary)' },
            { label: 'Active', value: totalEnabled, color: 'var(--status-success)' },
            { label: 'Configurable', value: totalConfigurable, color: 'var(--accent-primary)' },
            { label: 'Categories', value: categoryCount, color: 'var(--text-muted)' },
          ].map((stat, i) => (
            <React.Fragment key={stat.label}>
              {i > 0 && (
                <div style={{
                  width: 1, height: 28, backgroundColor: 'var(--border-default)',
                  margin: '0 20px', flexShrink: 0,
                }} />
              )}
              <div style={{ flex: 1, textAlign: 'center' }}>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                  color: 'var(--text-muted)', margin: '0 0 2px 0',
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                }}>
                  {stat.label}
                </p>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 18, fontWeight: 700,
                  color: stat.color, margin: 0,
                }}>
                  {stat.value}
                </p>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {[5, 3, 2].map((count, gi) => (
            <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="skeleton" style={{ width: 80, height: 14 }} />
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-default)' }} />
              </div>
              <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                {[...Array(count)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-md)' }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 20px', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--danger-border)',
          backgroundColor: 'var(--status-error-bg)',
        }}>
          <AlertTriangle size={16} color="var(--danger)" />
          <span style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--danger)', flex: 1,
          }}>
            {error}
          </span>
          <button
            type="button"
            onClick={fetchTools}
            style={{
              padding: '6px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--danger-border)',
              backgroundColor: 'transparent', color: 'var(--danger)',
              fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories */}
      {!loading && !error && data && orderedCategories.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {orderedCategories.map(([name, tools]) => (
            <CategorySection key={name} name={name} tools={tools} />
          ))}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && data && data.total === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: '60px 20px', gap: 12,
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 'var(--radius-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)',
          }}>
            <Wrench size={20} color="var(--text-muted)" />
          </div>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 500,
            color: 'var(--text-primary)', margin: 0,
          }}>
            No tools available
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: 0,
          }}>
            Tools will appear here once the backend registers them
          </p>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
