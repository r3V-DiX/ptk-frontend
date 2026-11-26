'use client';
// src/app/dashboard/tools/tools-category-section.tsx
// Authoritative Pentoolkit V2 Tools Category Section Component

import React from 'react';
import {
  Globe,
  HardDrive,
  Eye,
  Mail,
  FileText,
  Wrench,
} from 'lucide-react';
import type { ToolEntry } from './tools-components';
import { ToolCard } from './tools-card';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Web Scanner': <Globe size={18} className="text-indigo-400" />,
  'Network': <HardDrive size={18} className="text-blue-400" />,
  'Recon': <Eye size={18} className="text-amber-400" />,
  'Email Security': <Mail size={18} className="text-emerald-400" />,
  'CMS': <FileText size={18} className="text-orange-400" />,
  'Injection & Fuzzing': <Wrench size={18} className="text-rose-400" />,
  'Cloud & DevSecOps': <HardDrive size={18} className="text-sky-400" />,
  'Intel API': <Globe size={18} className="text-teal-400" />,
};

interface ToolsCategorySectionProps {
  name: string;
  tools: ToolEntry[];
  isAdminDisabled?: boolean;
  onQuickRun?: (toolId: string) => void;
}

export function ToolsCategorySection({
  name,
  tools,
  isAdminDisabled,
  onQuickRun,
}: ToolsCategorySectionProps) {
  const activeCount = tools.filter((t) => t.enabled && !isAdminDisabled).length;
  const totalCount = tools.length;
  const icon = CATEGORY_ICONS[name] || <Wrench size={18} className="text-indigo-400" />;

  return (
    <section aria-labelledby={`category-${name.toLowerCase().replace(/\s+/g, '-')}`} className="space-y-2.5">
      {/* Category Section Header */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shadow-2xs">
            {icon}
          </div>
          <h2
            id={`category-${name.toLowerCase().replace(/\s+/g, '-')}`}
            className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0"
          >
            {name}
          </h2>
        </div>

        <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
          {activeCount}/{totalCount} active
        </span>
      </div>

      {/* Grid of Tool Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {tools.map((tool) => (
          <ToolCard
            key={tool.id}
            tool={tool}
            isAdminDisabled={isAdminDisabled}
            onQuickRun={onQuickRun}
          />
        ))}
      </div>
    </section>
  );
}
