'use client';
// src/components/ui/ptk/navigation/SectionTabs.tsx
// Horizontal tab bar. Compact variant for panel headers.

import React from 'react';

interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
}

interface SectionTabsProps {
  tabs: TabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  compact?: boolean;
  className?: string;
}

export function SectionTabs({
  tabs,
  activeId,
  onSelect,
  compact = false,
  className = '',
}: SectionTabsProps) {
  return (
    <div
      className={['ptk-tabs', compact ? 'ptk-tabs--compact' : '', className].filter(Boolean).join(' ')}
      role="tablist"
    >
      {tabs.map(tab => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === activeId}
          disabled={tab.disabled}
          onClick={() => !tab.disabled && onSelect(tab.id)}
          className={['ptk-tabs__tab', tab.id === activeId ? 'ptk-tabs__tab--active' : ''].filter(Boolean).join(' ')}
        >
          {tab.icon && <span aria-hidden="true">{tab.icon}</span>}
          {tab.label}
          {tab.count !== undefined && (
            <span style={{
              fontSize: 10, fontWeight: 600,
              background: 'var(--bg-elevated)',
              borderRadius: 'var(--radius-pill)',
              padding: '1px 5px',
              color: tab.id === activeId ? 'var(--accent-primary)' : 'var(--text-muted)',
            }}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
