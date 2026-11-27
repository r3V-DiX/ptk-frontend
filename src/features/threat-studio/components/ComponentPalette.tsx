'use client';

import React, { useState } from 'react';
import { Cpu, Database, Globe, Plus, Shield, X } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { canCreate } from '../utils/roleHelpers';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

export type ComponentType = 'process' | 'datastore' | 'gateway' | 'external_entity';

export const PALETTE_ITEMS: {
  type: ComponentType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { type: 'process', label: 'Process', icon: Cpu },
  { type: 'datastore', label: 'Datastore', icon: Database },
  { type: 'gateway', label: 'Gateway', icon: Shield },
  { type: 'external_entity', label: 'External Entity', icon: Globe },
];

interface ComponentPaletteProps {
  onAddComponent: (payload: { name: string; component_type: ComponentType }) => void;
  isAdding?: boolean;
  isDraft?: boolean;
}

export function ComponentPalette({ onAddComponent, isAdding, isDraft = true }: ComponentPaletteProps) {
  const { orgRole, isPlatformAdmin } = useAuth();
  const allowed = canCreate(orgRole, isPlatformAdmin) && isDraft;
  const disabledReason = !isDraft ? 'Published versions are read-only' : 'Viewers cannot add components';

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<ComponentType>('process');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !allowed) return;
    onAddComponent({ name: name.trim(), component_type: type });
    setName('');
    setOpen(false);
  };

  return (
    <>
      <div
        role="toolbar"
        aria-label="Component palette"
        className={`${TS_SURFACES.card} flex items-center gap-1.5 p-1.5 shadow-lg`}
      >
        {PALETTE_ITEMS.map(({ type: itemType, label, icon: Icon }) => (
          <div
            key={itemType}
            draggable={allowed}
            onDragStart={(e) => {
              if (!allowed) return;
              e.dataTransfer.setData('application/threat-studio-component', itemType);
              e.dataTransfer.effectAllowed = 'move';
            }}
            title={allowed ? `Drag ${label} onto canvas` : disabledReason}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              allowed
                ? 'cursor-grab active:cursor-grabbing text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                : 'cursor-not-allowed opacity-50 text-[var(--text-muted)]'
            }`}
          >
            <Icon className="size-3.5 text-[var(--accent-primary)]" />
            <span className="hidden sm:inline">{label}</span>
          </div>
        ))}

        <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

        <button
          type="button"
          disabled={!allowed || isAdding}
          onClick={() => allowed && setOpen(true)}
          title={allowed ? 'Add Component' : disabledReason}
          className={`${TS_BUTTONS.primary} py-1 px-2.5 text-xs ${
            !allowed ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <Plus className="size-3.5" />
          Add Component
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-comp-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSubmit}
            className={`${TS_SURFACES.card} w-full max-w-sm p-5 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 id="add-comp-title" className={TS_TYPOGRAPHY.cardHeader}>
                Add Component
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="comp-name-input" className="block text-xs font-medium">
                Component Name
              </label>
              <input
                id="comp-name-input"
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Auth Service"
                className={TS_SURFACES.input}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="comp-type-select" className="block text-xs font-medium">
                Component Type
              </label>
              <select
                id="comp-type-select"
                value={type}
                onChange={(e) => setType(e.target.value as ComponentType)}
                className={TS_SURFACES.input}
              >
                {PALETTE_ITEMS.map((item) => (
                  <option key={item.type} value={item.type}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={TS_BUTTONS.secondary}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim() || isAdding}
                className={TS_BUTTONS.primary}
              >
                {isAdding ? 'Adding...' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
