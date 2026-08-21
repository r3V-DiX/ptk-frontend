'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { List as Menu, SidebarSimple } from '@phosphor-icons/react';
import { useBreadcrumb } from '@/contexts/breadcrumb-context';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { TopNavActions } from './TopNavActions';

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
  clients:           'Clients',
  engagements:       'Engagements',
  targets:           'Targets',
  billing:           'Plans & Billing',
  'org-settings':    'Organization',
  'manual-findings': 'Manual Findings',
};


function isIdSegment(seg: string): boolean {
  return (
    /^(scan|bulk)_\d{8}_\d{6}_[a-f0-9]+$/i.test(seg) ||
    /^(tgt|eng|cli)_[a-f0-9]{16}$/i.test(seg) ||
    /^mf_[a-f0-9]{16}$/i.test(seg) ||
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
  if (/^(tgt|eng|cli)_/.test(seg)) {
    const prefix = seg.slice(0, 3);
    return `${prefix}_…${seg.slice(-6)}`;
  }
  return seg.slice(0, 8) + '…';
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const pathname      = usePathname();
  const { overrides } = useBreadcrumb();
  const collapsed     = useSidebarStore(s => s.collapsed);
  const toggleSidebar = useSidebarStore(s => s.toggle);

  const allSegments     = pathname.split('/').filter(Boolean);
  const isSubRoute      = allSegments.length > 1 && (allSegments[0] === 'dashboard' || allSegments[0] === 'admin');
  const rootPrefix      = isSubRoute ? '/' + allSegments[0] : '';
  const displaySegments = isSubRoute ? allSegments.slice(1) : allSegments;

  const resolveLabel = (seg: string): string => {
    if (overrides[seg])     return overrides[seg];
    if (breadcrumbMap[seg]) return breadcrumbMap[seg];
    if (isIdSegment(seg))   return truncateId(seg);
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  return (
    <header role="banner" className="sh-topnav">
      {/* ── Left: brand + hamburger + sidebar-toggle + breadcrumb ── */}
      <div className="sh-topnav__left">
        {/* Mobile Brand & Navigation Drawer Trigger — unified interactive pill */}
        <button
          type="button"
          onClick={onMenuClick}
          className="flex md:hidden items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs group flex-shrink-0"
          aria-label="Open navigation menu"
          title="Open navigation menu"
        >
          <Menu size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--accent-primary-text)] transition-colors flex-shrink-0" />
          <Image src="/logo.svg" alt="Pentoolkit" width={92} height={28} unoptimized priority className="h-5.5 w-auto" />
        </button>

        {/* Breadcrumb — hidden on mobile so header does not overflow */}
        <nav aria-label="Breadcrumb" className="sh-breadcrumb hidden md:flex">
          {displaySegments.map((seg, i) => {
            const isLast = i === displaySegments.length - 1;
            const href   = rootPrefix + '/' + displaySegments.slice(0, i + 1).join('/');
            const label  = resolveLabel(seg);
            const isId   = isIdSegment(seg);

            return (
              <span key={`${seg}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexShrink: isLast ? 1 : 0, minWidth: 0 }}>
                {i > 0 && <span aria-hidden="true" className="sh-breadcrumb__sep">·</span>}
                {isLast ? (
                  <span
                    aria-current="page"
                    className={`sh-breadcrumb__current${isId ? ' sh-breadcrumb__current--mono' : ''}`}
                    title={seg}
                  >
                    {label}
                  </span>
                ) : (
                  <Link
                    href={href}
                    className={`sh-breadcrumb__link${isId ? ' sh-breadcrumb__link--mono' : ''}`}
                    title={isId ? seg : undefined}
                  >
                    {label}
                  </Link>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      {/* ── Right: TopNavActions ── */}
      <TopNavActions />
    </header>
  );
}
