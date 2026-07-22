'use client';
// src/components/ui/ptk/overlays/ContextMenu.tsx
// Fixed-positioned context menu. Caller controls visibility and position.

import React, { useEffect, useRef } from 'react';

interface MenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

type MenuEntry = MenuItem | 'sep';

interface ContextMenuProps {
  items: MenuEntry[];
  x: number;
  y: number;
  onClose: () => void;
  className?: string;
}

export function ContextMenu({ items, x, y, onClose, className = '' }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className={['ptk-context-menu', className].filter(Boolean).join(' ')}
      style={{ top: y, left: x }}
      role="menu"
    >
      {items.map((item, idx) => {
        if (item === 'sep') {
          return <div key={`sep-${idx}`} className="ptk-context-menu__sep" role="separator" />;
        }
        return (
          <button
            key={item.id}
            role="menuitem"
            disabled={item.disabled}
            onClick={() => { item.onClick(); onClose(); }}
            className={['ptk-context-menu__item', item.danger ? 'ptk-context-menu__item--danger' : ''].filter(Boolean).join(' ')}
          >
            {item.icon && <span aria-hidden="true">{item.icon}</span>}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
