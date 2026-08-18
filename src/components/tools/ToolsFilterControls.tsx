'use client';

import React from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import type { ToolEntry } from '@/app/dashboard/tools/tools-components';

export type FilterState = 'all' | 'active' | 'inactive' | 'configurable';

export function ToolsFilterControls({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  categoryOrder,
  categories,
}: {
  search: string;
  setSearch: (s: string) => void;
  statusFilter: FilterState;
  setStatusFilter: (f: FilterState) => void;
  categoryFilter: string;
  setCategoryFilter: (c: string) => void;
  categoryOrder: string[];
  categories?: Record<string, ToolEntry[]>;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {/* Search bar */}
        <div
          style={{
            position: 'relative',
            flex: '1 1 260px',
            maxWidth: 420,
          }}
        >
          <MagnifyingGlass
            size={14}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            id="tools-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools by name, port, CVE, or capability (Press '/' to focus)..."
            style={{
              width: '100%',
              height: 36,
              padding: '0 32px 0 34px',
              fontSize: 12,
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              outline: 'none',
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 2,
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Status filter pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'configurable', label: 'Configurable' },
            { id: 'inactive', label: 'Inactive' },
          ].map((f) => {
            const isActive = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id as FilterState)}
                style={{
                  padding: '5px 12px',
                  fontSize: 11,
                  fontWeight: isActive ? 600 : 500,
                  borderRadius: 'var(--radius-pill)',
                  border: `1px solid ${isActive ? 'var(--accent-border)' : 'var(--border-default)'}`,
                  backgroundColor: isActive ? 'var(--accent-subtle)' : 'var(--bg-card)',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category quick filter chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          style={{
            padding: '4px 10px',
            fontSize: 11,
            fontWeight: categoryFilter === 'all' ? 700 : 500,
            borderRadius: 'var(--radius-sm)',
            border: `1px solid ${categoryFilter === 'all' ? 'var(--accent-primary)' : 'var(--border-default)'}`,
            backgroundColor: categoryFilter === 'all' ? 'var(--accent-primary)' : 'var(--bg-card)',
            color: categoryFilter === 'all' ? 'var(--text-inverse)' : 'var(--text-secondary)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          All Categories
        </button>

        {categoryOrder.map((cat) => {
          const count = categories?.[cat]?.length ?? 0;
          const isCatActive = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: isCatActive ? 600 : 500,
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${isCatActive ? 'var(--accent-border)' : 'var(--border-default)'}`,
                backgroundColor: isCatActive ? 'var(--accent-subtle)' : 'var(--bg-card)',
                color: isCatActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{cat}</span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  color: isCatActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
