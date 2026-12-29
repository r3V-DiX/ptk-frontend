'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { List as Menu } from '@phosphor-icons/react';
import { useBreadcrumb } from '@/contexts/breadcrumb-context';
import { TopNavActions } from './TopNavActions';
import TargetSwitcher from './TargetSwitcher';
import { loadAiPentestSwitcherOptions } from '@/features/ai-pentest/utils/switch-target';

interface TopNavProps {
  onMenuClick: () => void;
}

const breadcrumbMap: Record<string, string> = {
  dashboard:         'Dashboard',
  scans:             'Scans',
  findings:          'Findings',
  reports:           'Reports',
  profile:           'Profile',
  admin:             'Admin',
  new:               'New Scan',
  settings:          'Settings',
  'scheduled-scans': 'Scheduled Scans',
  'bulk-scans':      'Bulk Scans',
  tools:             'Tools',
  bulk:              'Bulk',
  report:            'Report',
  targets:           'Targets',
  billing:           'Plans & Billing',
  'scans-overview':  'Scans',
  intelligence:      'Intelligence',
  exploits:          'Exploit Intelligence',
  graph:             'Threat Graph',
  'ai-pentest':      'AI Pentest',
  'org-settings':    'Organization',
};


function isIdSegment(seg: string): boolean {
  return (
    /^(scan|bulk)_\d{8}_\d{6}_[a-f0-9]+$/i.test(seg) ||
    /^tgt_[a-f0-9]{16}$/i.test(seg) ||
    /^sched_[a-f0-9]{16}$/i.test(seg) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)
  );
}

function truncateId(seg: string): string {
  if (/^(scan|bulk)_/.test(seg)) {
    const suffix = seg.split('_').pop() ?? seg;
    const prefix = seg.startsWith('bulk') ? 'bulk' : 'scan';
    return `${prefix}_…${suffix}`;
  }
  if (/^tgt_/.test(seg)) {
    return `tgt_…${seg.slice(-6)}`;
  }
  return seg.slice(0, 8) + '…';
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const pathname      = usePathname();
  const { overrides, trail } = useBreadcrumb();
  const [scrolled, setScrolled] = useState(false);

  // <main> is the shell's scroll container; scroll events don't bubble, so listen in capture.
  useEffect(() => {
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el.id === 'main-content') setScrolled(el.scrollTop > 8);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  const allSegments     = pathname.split('/').filter(Boolean);
  const isSubRoute      = allSegments.length > 1 && (allSegments[0] === 'dashboard' || allSegments[0] === 'admin');
  const rootPrefix      = isSubRoute ? '/' + allSegments[0] : '';
  const displaySegments = isSubRoute ? allSegments.slice(1) : allSegments;

  const resolveLabel = (seg: string, i?: number, segs?: string[]): string => {
    if (overrides[seg])     return overrides[seg];
    const prev = i !== undefined && i > 0 && segs ? segs[i - 1] : undefined;
    if (seg === 'new') {
      if (prev === 'ai-pentest') return 'New Assessment';
      if (prev === 'scheduled-scans') return 'New Schedule';
      if (prev === 'reports' || prev === 'builder') return 'New Report';
      return 'New Scan';
    }
    if (breadcrumbMap[seg]) return breadcrumbMap[seg];
    if (isIdSegment(seg))   return truncateId(seg);
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  // An explicit trail (set by a page) wins; otherwise derive crumbs from the URL path.
  const crumbs: { key: string; label: string; href?: string; isId?: boolean; targetId?: string }[] = trail
    ? trail.map(c => ({ key: c.label, label: c.label, href: c.href, targetId: c.targetId }))
    : displaySegments.map((seg, i) => ({
        key:   seg,
        label: resolveLabel(seg, i, displaySegments),
        href:  i === displaySegments.length - 1 ? undefined : rootPrefix + '/' + displaySegments.slice(0, i + 1).join('/'),
        isId:  isIdSegment(seg),
      }));

  // On /dashboard/targets/<id> the last crumb becomes a target switcher.
  const targetDetailId = !trail && allSegments.length === 3 && allSegments[0] === 'dashboard' && allSegments[1] === 'targets'
    ? allSegments[2] : null;

  return (
    <header role="banner" className="sh-topnav" data-scrolled={scrolled || undefined}>
      {/* ── Left: brand + hamburger + sidebar-toggle + breadcrumb ── */}
      <div className="sh-topnav__left tn-in">
        {/* Mobile Brand & Navigation Drawer Trigger — unified interactive pill */}
        <button
          type="button"
          onClick={onMenuClick}
          className="tn-chip flex md:hidden items-center gap-2 px-2.5 py-1.5 rounded-xl cursor-pointer group flex-shrink-0"
          aria-label="Open navigation menu"
          title="Open navigation menu"
        >
          <Menu size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--accent-primary-text)] transition-colors flex-shrink-0" />
          <Image src="/logo.svg" alt="Pentoolkit" width={92} height={28} unoptimized priority className="h-5.5 w-auto" />
        </button>

        {/* Breadcrumb — hidden on mobile so header does not overflow */}
        <nav aria-label="Breadcrumb" className="sh-breadcrumb hidden md:flex items-center min-w-0 flex-shrink">
          {crumbs.map((c, i) => (
            <span key={`${c.key}-${i}`} className="flex items-center gap-1.5 flex-shrink min-w-0">
              {i > 0 && <span aria-hidden="true" className="sh-breadcrumb__sep flex-shrink-0">·</span>}
              {c.targetId ? (
                <TargetSwitcher currentId={c.targetId} label={c.label} resolved loadOptions={loadAiPentestSwitcherOptions} />
              ) : c.href === undefined && targetDetailId && i === crumbs.length - 1 ? (
                <TargetSwitcher currentId={targetDetailId} label={c.label} resolved={Boolean(overrides[targetDetailId])} />
              ) : c.href === undefined ? (
                <span
                  aria-current="page"
                  className={`sh-breadcrumb__current truncate max-w-[110px] lg:max-w-[160px] xl:max-w-none${c.isId ? ' sh-breadcrumb__current--mono' : ''}`}
                  title={c.key}
                >
                  {c.label}
                </span>
              ) : (
                <Link
                  href={c.href}
                  className={`sh-breadcrumb__link truncate max-w-[90px] lg:max-w-[130px] xl:max-w-none${c.isId ? ' sh-breadcrumb__link--mono' : ''}`}
                  title={c.isId ? c.key : undefined}
                >
                  {c.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      {/* ── Right: TopNavActions ── */}
      <TopNavActions />
    </header>
  );
}
