// Path: src/components/new-scan/components/SpecializedPresetGrid.tsx
// Authoritative Pentoolkit V2 Specialized Presets Grid (Matching Reference UI media_1787583641711.png)

'use client';

import React from 'react';
import {
  Mail,
  Search,
  Server,
  Bug,
  Box,
  Sparkles,
  Settings2,
  Cloud,
  ShieldCheck,
  Code2,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { EnrichedPreset } from '@/features/scans/hooks/use-scan-presets';

interface SpecializedPresetGridProps {
  selectedPreset: string;
  onSelect: (presetId: string) => void;
  presets?: EnrichedPreset[];
  isPlatformAdmin?: boolean;
}

const PRESET_ICONS: Record<string, { icon: React.ElementType; color: string }> = {
  ssl_cert:  { icon: Lock,        color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  api:       { icon: Code2,       color: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
  email:     { icon: Mail,        color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
  recon:     { icon: Search,      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  network:   { icon: Server,      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  injection: { icon: Bug,         color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  owasp:     { icon: ShieldCheck, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  cloud:     { icon: Cloud,       color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  container: { icon: Box,         color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
  adaptive:  { icon: Sparkles,    color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' },
  custom:    { icon: Settings2,   color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
};

const DEFAULT_SPECIALIZED_IDS = ['ssl_cert', 'api', 'email', 'recon', 'network', 'injection', 'owasp', 'cloud', 'container', 'adaptive', 'custom'];

export function SpecializedPresetGrid({
  selectedPreset,
  onSelect,
  presets,
  isPlatformAdmin = false,
}: SpecializedPresetGridProps) {
  const items = React.useMemo(() => {
    if (presets && presets.length > 0) {
      // Filter out primary profiles and restrict custom to platform admins
      let specialized = presets.filter((p) => !['quick', 'vuln', 'deep'].includes(p.id));
      if (!isPlatformAdmin) {
        specialized = specialized.filter((p) => p.id !== 'custom');
      }
      return specialized.map((p) => {
        const meta = PRESET_ICONS[p.id] || { icon: Sparkles, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' };
        let toolsLabel = `${p.tools.length} tools`;
        if (p.id === 'adaptive') toolsLabel = '3 phases';
        if (p.id === 'custom') toolsLabel = 'Custom';

        let timeLabel = p.estimated_minutes ? `~${p.estimated_minutes} min` : 'Custom setup';

        return {
          id: p.id,
          name: p.label,
          tagline: p.description,
          time: timeLabel,
          tools: toolsLabel,
          icon: meta.icon,
          iconColor: meta.color,
        };
      });
    }

    const ids = isPlatformAdmin
      ? DEFAULT_SPECIALIZED_IDS
      : DEFAULT_SPECIALIZED_IDS.filter((id) => id !== 'custom');

    return ids.map((id) => {
      const meta = PRESET_ICONS[id] || { icon: Sparkles, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' };
      return {
        id,
        name: id.toUpperCase(),
        tagline: '',
        time: '~5 min',
        tools: 'Tools',
        icon: meta.icon,
        iconColor: meta.color,
      };
    });
  }, [presets]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {items.map((p) => {
        const isSelected = selectedPreset === p.id;
        const IconComponent = p.icon;

        return (
          <div
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'group p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer select-none space-y-2.5 shadow-2xs',
              isSelected
                ? 'border-indigo-500 bg-indigo-500/[0.04] ring-2 ring-indigo-500/15'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/30 hover:border-indigo-500/30 hover:bg-[var(--bg-elevated)]/60'
            )}
          >
            {/* Top row: Icon + Radio circle */}
            <div className="flex items-start justify-between gap-2">
              <div className={cn('size-8 rounded-xl flex items-center justify-center shrink-0 border', p.iconColor)}>
                <IconComponent size={16} strokeWidth={2.2} />
              </div>

              {/* Radio Indicator */}
              <div
                className={cn(
                  'size-4 rounded-full flex items-center justify-center shrink-0 transition-all mt-0.5',
                  isSelected
                    ? 'border-2 border-indigo-500 bg-indigo-500'
                    : 'border border-[var(--border-default)] bg-[var(--bg-card)] group-hover:border-[var(--border-strong)]'
                )}
              >
                {isSelected && <span className="size-1.5 rounded-full bg-white" />}
              </div>
            </div>

            {/* Title & Description */}
            <div>
              <h4 className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] m-0 truncate">
                {p.name}
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-relaxed m-0">
                {p.tagline}
              </p>
            </div>

            {/* Footer: Time + Tools count */}
            <div className="flex items-center justify-between pt-1 text-[10px] font-mono text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
              <span>{p.time}</span>
              <span>{p.tools}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
