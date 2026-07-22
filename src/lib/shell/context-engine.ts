'use client';

// ─── Shell Context Engine ─────────────────────────────────────────────────────
// Parses the current pathname and returns structured page context.
// Every shell component reads from this — never reads pathname directly.
// This is the single source of truth for "where is the user?"

export type PageKind =
  | 'dashboard'
  | 'targets'
  | 'target-detail'
  | 'findings'
  | 'finding-detail'
  | 'scans'
  | 'scan-detail'
  | 'scan-new'
  | 'bulk-scans'
  | 'bulk-scan-detail'
  | 'scheduled-scans'
  | 'reports'
  | 'report-detail'
  | 'engagements'
  | 'clients'
  | 'tools'
  | 'tool-detail'
  | 'profile'
  | 'settings'
  | 'admin'
  | 'other';

export interface PageContext {
  kind:       PageKind;
  entityId:   string | null;     // UUID or scan ID extracted from path
  label:      string;            // Human-readable page name
  section:    'exposure' | 'operations' | 'reporting' | 'administration' | 'workspace';
  icon:       string;            // emoji shorthand for fast rendering
}

export interface ContextAction {
  id:       string;
  label:    string;
  sublabel?: string;
  href?:    string;
  action?:  () => void;
  keywords: string[];
  icon:     string;             // emoji
  pinned?:  boolean;
  aiAction?: boolean;
}

// ─── Parse pathname → PageContext ─────────────────────────────────────────────

export function parsePageContext(pathname: string): PageContext {
  const segs = pathname.split('/').filter(Boolean);
  const after = segs.slice(1); // strip 'dashboard'

  const isId = (s: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(s) ||
    /^(scan|bulk)_\d{8}/i.test(s);

  const first  = after[0] ?? '';
  const second = after[1] ?? '';

  if (first === 'targets' && second && isId(second)) {
    return { kind: 'target-detail',    entityId: second, label: 'Target Details', section: 'exposure',      icon: '🎯' };
  }
  if (first === 'targets') {
    return { kind: 'targets',          entityId: null,   label: 'Targets',        section: 'exposure',      icon: '🎯' };
  }
  if (first === 'findings' && second && isId(second)) {
    return { kind: 'finding-detail',   entityId: second, label: 'Finding',        section: 'exposure',      icon: '⚠️' };
  }
  if (first === 'findings') {
    return { kind: 'findings',         entityId: null,   label: 'Findings',       section: 'exposure',      icon: '⚠️' };
  }
  if (first === 'scans' && second === 'new') {
    return { kind: 'scan-new',         entityId: null,   label: 'New Scan',       section: 'operations',    icon: '▶️' };
  }
  if (first === 'scans' && second && isId(second)) {
    return { kind: 'scan-detail',      entityId: second, label: 'Scan Details',   section: 'operations',    icon: '🔍' };
  }
  if (first === 'scans') {
    return { kind: 'scans',            entityId: null,   label: 'Scans',          section: 'operations',    icon: '🔍' };
  }
  if (first === 'bulk-scans' && second && isId(second)) {
    return { kind: 'bulk-scan-detail', entityId: second, label: 'Bulk Scan',      section: 'operations',    icon: '📦' };
  }
  if (first === 'bulk-scans') {
    return { kind: 'bulk-scans',       entityId: null,   label: 'Bulk Scans',     section: 'operations',    icon: '📦' };
  }
  if (first === 'scheduled-scans') {
    return { kind: 'scheduled-scans',  entityId: null,   label: 'Scheduled',      section: 'operations',    icon: '📅' };
  }
  if (first === 'reports' && second && isId(second)) {
    return { kind: 'report-detail',    entityId: second, label: 'Report',         section: 'reporting',     icon: '📊' };
  }
  if (first === 'reports') {
    return { kind: 'reports',          entityId: null,   label: 'Reports',        section: 'reporting',     icon: '📊' };
  }
  if (first === 'engagements') {
    return { kind: 'engagements',      entityId: null,   label: 'Engagements',    section: 'reporting',     icon: '💼' };
  }
  if (first === 'clients') {
    return { kind: 'clients',          entityId: null,   label: 'Clients',        section: 'reporting',     icon: '👥' };
  }
  if (first === 'tools' && second) {
    return { kind: 'tool-detail',      entityId: second, label: 'Tool',           section: 'administration', icon: '🔧' };
  }
  if (first === 'tools') {
    return { kind: 'tools',            entityId: null,   label: 'Tools',          section: 'administration', icon: '🔧' };
  }
  if (first === 'profile') {
    return { kind: 'profile',          entityId: null,   label: 'Profile',        section: 'administration', icon: '👤' };
  }
  if (first === 'settings') {
    return { kind: 'settings',         entityId: null,   label: 'Settings',       section: 'administration', icon: '⚙️' };
  }
  if (segs[0] === 'admin') {
    return { kind: 'admin',            entityId: null,   label: 'Admin',          section: 'administration', icon: '🛡️' };
  }
  if (first === '' || first === 'dashboard') {
    return { kind: 'dashboard',        entityId: null,   label: 'Dashboard',      section: 'workspace',     icon: '🏠' };
  }
  return { kind: 'other', entityId: null, label: 'Pentoolkit', section: 'workspace', icon: '🔒' };
}

// ─── Context-aware actions per page ──────────────────────────────────────────

export function getContextActions(ctx: PageContext): ContextAction[] {
  switch (ctx.kind) {
    case 'dashboard':
      return [
        { id: 'ca-new-scan',       label: 'Run New Scan',         sublabel: 'Start scanning a target', href: '/dashboard/scans/new',         keywords: ['scan', 'run', 'new'],        icon: '▶️', pinned: true  },
        { id: 'ca-add-target',     label: 'Add Target',           sublabel: 'Register an asset',       href: '/dashboard/targets',           keywords: ['target', 'asset', 'add'],    icon: '🎯', pinned: true  },
        { id: 'ca-view-findings',  label: 'Review Findings',      sublabel: 'See all open issues',     href: '/dashboard/findings',          keywords: ['findings', 'issues', 'open'], icon: '⚠️'                },
        { id: 'ca-ai-briefing',    label: 'AI Security Briefing', sublabel: 'Get AI analysis',         keywords: ['ai', 'briefing', 'analysis'], icon: '🤖', aiAction: true               },
        { id: 'ca-gen-report',     label: 'Generate Report',      sublabel: 'Export findings as PDF',  href: '/dashboard/reports',           keywords: ['report', 'pdf', 'export'],   icon: '📊'                },
      ];
    case 'targets':
    case 'target-detail':
      return [
        { id: 'ca-scan-target',    label: 'Scan This Target',     sublabel: 'Run a vulnerability scan', href: '/dashboard/scans/new',         keywords: ['scan', 'run'],               icon: '▶️', pinned: true  },
        { id: 'ca-add-target',     label: 'Add New Target',       sublabel: 'Register another asset',  href: '/dashboard/targets',           keywords: ['target', 'add'],             icon: '🎯'                },
        { id: 'ca-view-at-risk',   label: 'View At-Risk Targets', sublabel: 'Filter by severity',      href: '/dashboard/targets',           keywords: ['risk', 'critical', 'filter'], icon: '🔴'               },
        { id: 'ca-target-reports', label: 'Generate Target Report', sublabel: 'Export target data',   href: '/dashboard/reports',           keywords: ['report', 'export'],          icon: '📊'                },
      ];
    case 'findings':
    case 'finding-detail':
      return [
        { id: 'ca-critical',       label: 'Filter Critical Only', sublabel: 'Focus on P0 issues',      href: '/dashboard/findings',          keywords: ['critical', 'filter', 'p0'],  icon: '🔴', pinned: true  },
        { id: 'ca-remediate-ai',   label: 'AI Remediation Guide', sublabel: 'Get fix recommendations', keywords: ['remediate', 'fix', 'ai'],    icon: '🤖', aiAction: true               },
        { id: 'ca-rescan',         label: 'Rescan Affected Asset',sublabel: 'Verify after fix',        href: '/dashboard/scans/new',         keywords: ['rescan', 'verify'],          icon: '▶️'                },
        { id: 'ca-gen-report',     label: 'Export Findings',      sublabel: 'PDF/CSV report',          href: '/dashboard/reports',           keywords: ['export', 'report'],          icon: '📊'                },
      ];
    case 'scans':
    case 'scan-detail':
    case 'scan-new':
      return [
        { id: 'ca-new-scan',       label: 'Launch New Scan',      sublabel: 'Scan a target',           href: '/dashboard/scans/new',         keywords: ['new', 'launch', 'scan'],     icon: '▶️', pinned: true  },
        { id: 'ca-schedule',       label: 'Schedule a Scan',      sublabel: 'Set up recurring scan',   href: '/dashboard/scheduled-scans/new', keywords: ['schedule', 'cron', 'recurring'], icon: '📅'           },
        { id: 'ca-bulk',           label: 'Bulk Scan',            sublabel: 'Scan multiple targets',   href: '/dashboard/bulk-scans',        keywords: ['bulk', 'multiple', 'mass'],  icon: '📦'                },
        { id: 'ca-view-findings',  label: 'View Scan Findings',   sublabel: 'See what was found',      href: '/dashboard/findings',          keywords: ['findings', 'results'],       icon: '⚠️'                },
      ];
    case 'reports':
    case 'report-detail':
      return [
        { id: 'ca-new-report',     label: 'Generate New Report',  sublabel: 'Create PDF/DOCX report',  href: '/dashboard/reports',           keywords: ['new', 'create', 'report'],   icon: '📊', pinned: true  },
        { id: 'ca-engagement',     label: 'Create Engagement',    sublabel: 'Scope a pentest project', href: '/dashboard/engagements',       keywords: ['engagement', 'project'],     icon: '💼'                },
        { id: 'ca-ai-summary',     label: 'AI Executive Summary', sublabel: 'Generate AI-written summary', keywords: ['ai', 'executive', 'summary'], icon: '🤖', aiAction: true          },
      ];
    default:
      return [
        { id: 'ca-new-scan',       label: 'Run New Scan',         sublabel: 'Start scanning',          href: '/dashboard/scans/new',         keywords: ['scan', 'run'],               icon: '▶️', pinned: true  },
        { id: 'ca-findings',       label: 'View Findings',        sublabel: 'Open issues',             href: '/dashboard/findings',          keywords: ['findings'],                  icon: '⚠️'                },
        { id: 'ca-dashboard',      label: 'Go to Dashboard',      sublabel: 'Security overview',       href: '/dashboard',                   keywords: ['home', 'dashboard'],         icon: '🏠'                },
      ];
  }
}

// ─── Copilot content per page ─────────────────────────────────────────────────

export interface CopilotPageContent {
  headline:    string;
  subtext:     string;
  dataSections: string[];  // what data sections to fetch/show
}

export function getCopilotPageContent(ctx: PageContext): CopilotPageContent {
  switch (ctx.kind) {
    case 'dashboard':
      return { headline: 'Security Overview', subtext: 'Your complete posture snapshot', dataSections: ['score', 'briefing', 'attention', 'trend'] };
    case 'targets':
      return { headline: 'Target Intelligence', subtext: 'Coverage gaps and at-risk assets', dataSections: ['target-summary', 'at-risk', 'scan-coverage'] };
    case 'target-detail':
      return { headline: 'Target Deep-Dive', subtext: 'Findings, scan history, and risk', dataSections: ['target-findings', 'target-scans', 'remediation'] };
    case 'findings':
      return { headline: 'Findings Analysis', subtext: 'Severity trends and remediation priority', dataSections: ['sev-breakdown', 'trending', 'remediation-queue'] };
    case 'finding-detail':
      return { headline: 'Finding Analysis', subtext: 'Impact, exploitability, and remediation', dataSections: ['cve', 'impact', 'remediation-steps', 'related'] };
    case 'scans':
    case 'scan-detail':
      return { headline: 'Scan Intelligence', subtext: 'Coverage, duration, and findings rate', dataSections: ['scan-summary', 'findings-from-scan', 'coverage'] };
    case 'reports':
      return { headline: 'Reporting Hub', subtext: 'Report quality and completeness', dataSections: ['report-summary', 'completeness', 'suggestions'] };
    default:
      return { headline: 'AI Security Copilot', subtext: 'Navigate to any page for context', dataSections: ['briefing'] };
  }
}
