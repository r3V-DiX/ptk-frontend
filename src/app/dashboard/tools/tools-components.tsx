'use client';
import React from 'react';
import Link from 'next/link';
import { Circle, Settings } from 'lucide-react';

export interface ToolEntry {
  id: string;
  label: string;
  description: string;
  category: string;
  report_color: string;
  report_icon: string;
  has_options: boolean;
  enabled: boolean;
}

export function ToolCard({ tool, isAdminDisabled }: { tool: ToolEntry; isAdminDisabled?: boolean }) {
  return (
    <Link
      href={`/dashboard/tools/${tool.id}`}
      style={{
        display: 'flex', flexDirection: 'column', gap: 10,
        padding: 16, borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        textDecoration: 'none',
        cursor: isAdminDisabled ? 'default' : 'pointer',
        transition: 'all var(--transition-fast)',
        opacity: isAdminDisabled ? 0.5 : 1,
      }}
      onMouseEnter={e => {
        if (!isAdminDisabled) {
          e.currentTarget.style.borderColor = 'var(--accent-border)';
          e.currentTarget.style.background = 'color-mix(in srgb, var(--accent-primary) 3%, var(--bg-card))';
        }
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border-default)';
        e.currentTarget.style.background = 'var(--bg-card)';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
          {tool.label}
        </span>
        {isAdminDisabled ? (
          <span style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-muted)',
            fontSize: 10, fontWeight: 600,
            padding: '2px 6px', borderRadius: 'var(--radius-sm)',
          }}>
            Disabled
          </span>
        ) : (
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
        )}
      </div>

      <p style={{
        fontFamily: 'var(--font-sans)', fontSize: 12, lineHeight: 1.5,
        color: 'var(--text-muted)', margin: 0, flex: 1,
        overflow: 'hidden', display: '-webkit-box',
        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
      }}>
        {tool.description}
      </p>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
          {tool.id}
        </span>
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
    </Link>
  );
}

export function CategorySection({ name, tools, allDisabled }: {
  name: string;
  tools: ToolEntry[];
  allDisabled?: boolean;
}) {
  const enabledCount = tools.filter(t => t.enabled).length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
          color: allDisabled ? 'var(--text-muted)' : 'var(--accent-primary)',
          backgroundColor: allDisabled ? 'var(--bg-elevated)' : 'var(--accent-subtle)',
        }}>
          {allDisabled ? `${tools.length}` : `${enabledCount}/${tools.length}`}
        </span>
      </div>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} isAdminDisabled={allDisabled} />
        ))}
      </div>
    </div>
  );
}
