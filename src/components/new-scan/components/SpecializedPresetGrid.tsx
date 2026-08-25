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
} from 'lucide-react';
import { cn } from '@/lib/cn';

interface SpecializedPresetGridProps {
  selectedPreset: string;
  onSelect: (presetId: string) => void;
}

const SPECIALIZED_PRESETS = [
  {
    id: 'email',
    name: 'Email Security & Spoofing',
    tagline: 'Assess DMARC, SPF, DKIM, and email spoofing exposure.',
    time: '~1 min',
    tools: '2 tools',
    icon: Mail,
    iconColor: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    id: 'recon',
    name: 'Reconnaissance',
    tagline: 'Discover subdomains, DNS records, and attack surface.',
    time: '~8 min',
    tools: '5 tools',
    icon: Search,
    iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    id: 'network',
    name: 'Network & Port Recon',
    tagline: 'Enumerate ports, services, and network exposure.',
    time: '~5 min',
    tools: '2 tools',
    icon: Server,
    iconColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  },
  {
    id: 'injection',
    name: 'Web Injection Suite',
    tagline: 'Test common application injection weaknesses.',
    time: '~15 min',
    tools: '5 tools',
    icon: Bug,
    iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    id: 'container',
    name: 'Container & Repo Scan',
    tagline: 'Assess repository and dependency security issues.',
    time: '~3 min',
    tools: '1 tools',
    icon: Box,
    iconColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    id: 'adaptive',
    name: 'Adaptive AI Assessment',
    tagline: 'Use AI-assisted routing to choose relevant scan paths.',
    time: '~25 min',
    tools: '3 phases',
    icon: Sparkles,
    iconColor: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
  {
    id: 'custom',
    name: 'Custom Profile',
    tagline: 'Choose individual tools and configure execution manually.',
    time: 'Custom setup',
    tools: 'Custom',
    icon: Settings2,
    iconColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  },
];

export function SpecializedPresetGrid({
  selectedPreset,
  onSelect,
}: SpecializedPresetGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {SPECIALIZED_PRESETS.map((p) => {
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
