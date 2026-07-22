'use client';
// src/components/ui/ptk/navigation/SidebarSection.tsx
// Sidebar navigation group with a labelled section and a list of items.

import React from 'react';

interface SidebarItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  href?: string;
}

interface SidebarSectionProps {
  label?: string;
  items: SidebarItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  className?: string;
}

export function SidebarSection({
  label,
  items,
  activeId,
  onSelect,
  className = '',
}: SidebarSectionProps) {
  return (
    <div className={['ptk-sidebar-section', className].filter(Boolean).join(' ')}>
      {label && <span className="ptk-sidebar-section__label">{label}</span>}
      <div className="ptk-sidebar-section__body">
        {items.map(item => {
          const isActive = item.id === activeId;
          const cls = [
            'ptk-sidebar-section__item',
            isActive ? 'ptk-sidebar-section__item--active' : '',
          ].filter(Boolean).join(' ');

          if (item.href) {
            return (
              <a key={item.id} href={item.href} className={cls}>
                {item.icon && <span aria-hidden="true">{item.icon}</span>}
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.label}
                </span>
                {item.badge}
              </a>
            );
          }

          return (
            <button key={item.id} className={cls} onClick={() => onSelect?.(item.id)}>
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
              {item.badge}
            </button>
          );
        })}
      </div>
    </div>
  );
}
