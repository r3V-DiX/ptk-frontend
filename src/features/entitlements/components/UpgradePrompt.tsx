import React from 'react';
import Link from 'next/link';
import {
  Lock,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Layers,
  Clock,
  Network,
  Briefcase,
  Users,
  FileSpreadsheet,
  Zap,
  ShieldCheck,
  Radar,
  Database,
} from 'lucide-react';
import type { PlanTier } from '@/types/entitlements.types';

interface UpgradePromptProps {
  featureName: string;
  description?: string;
  requiredTier?: PlanTier | string;
  isSuspended?: boolean;
  className?: string;
  compact?: boolean;
  featureKey?: string;
}

interface FeatureMeta {
  icon: React.ElementType;
  badge: string;
  headerSub: string;
  metrics: { label: string; value: string; sub: string; icon: React.ElementType }[];
  highlights: { title: string; desc: string }[];
}

const FEATURE_CONFIG: Record<string, FeatureMeta> = {
  bulk_scans: {
    icon: Layers,
    badge: 'ENTERPRISE / PRO CAPABILITY',
    headerSub: 'Execute distributed vulnerability assessments across entire IP subnets, CIDR ranges, and multi-domain perimeters.',
    metrics: [
      { label: 'Parallel Nodes', value: 'Up to 50x', sub: 'Concurrent scanning worker threads', icon: Zap },
      { label: 'Target Scope', value: 'CIDR /24', sub: 'Subnets, host batches & text lists', icon: Database },
      { label: 'Export Engine', value: 'PDF & CSV', sub: 'Executive aggregated audit reports', icon: FileSpreadsheet },
      { label: 'Detection Modules', value: 'Multi-Tool', sub: 'Nuclei, Nmap, SSL, Subfinder', icon: ShieldCheck },
    ],
    highlights: [
      { title: 'Batch Target Processing', desc: 'Paste raw lists of up to 500 domains or upload discovery CSV/TXT files to launch unified scans.' },
      { title: 'Orchestrated DAST Pipeline', desc: 'Distributed worker instances execute parallel port audits, SSL posture checks, and CVE fuzzing.' },
      { title: 'Unified Batch Analytics', desc: 'Get combined severity heatmaps, deduplicated finding tallies, and exportable compliance summaries.' },
    ],
  },
  scheduled_scans: {
    icon: Clock,
    badge: 'CONTINUOUS SECURITY AUTOMATION',
    headerSub: 'Automate recurring perimeter assessments, hourly/daily health checks, and change-detection audits.',
    metrics: [
      { label: 'Cron Precision', value: 'Custom', sub: 'Hourly, daily, weekly, or cron specs', icon: Clock },
      { label: 'Target Rotation', value: 'Automated', sub: 'Runs across active perimeters', icon: Radar },
      { label: 'Alerting Webhooks', value: 'Instant', sub: 'Slack, Email & SIEM notifications', icon: Zap },
      { label: 'Regression Tracking', value: 'Diff Engine', sub: 'Identifies newly surfaced CVEs', icon: ShieldCheck },
    ],
    highlights: [
      { title: 'Custom Cron Engine', desc: 'Configure continuous monitoring with standard cron expressions or simple hourly/weekly presets.' },
      { title: 'Automated Vulnerability Diffing', desc: 'Instantly get notified when new ports open or new high-severity CVEs surface on your attack surface.' },
      { title: 'Zero Maintenance Execution', desc: 'Cloud daemon manages task dispatching, retries, and failure recovery without local infrastructure.' },
    ],
  },
  threat_graph: {
    icon: Network,
    badge: 'VISUAL ATTACK SURFACE TOPOLOGY',
    headerSub: 'Visualize asset relationships, DNS graph hierarchies, open ports, and attack paths in interactive 3D.',
    metrics: [
      { label: 'Graph Layout', value: 'Force-Directed', sub: 'Dynamic topology clustering', icon: Network },
      { label: 'Relationship Mapping', value: 'Deep DNS', sub: 'Apex, subdomains, CNAMEs & IPs', icon: Database },
      { label: 'Attack Paths', value: 'Identified', sub: 'Chained vulnerability pivots', icon: Zap },
      { label: 'Export Formats', value: 'SVG & PNG', sub: 'Presentation-ready architectural diagrams', icon: FileSpreadsheet },
    ],
    highlights: [
      { title: 'Interactive Perimeter Topology', desc: 'Inspect how subdomains, DNS records, load balancers, and hosts interconnect in real-time.' },
      { title: 'Attack Path Highlighting', desc: 'Spot exposed perimeter paths and pivot risks before adversaries exploit them.' },
      { title: 'Cluster Intelligence', desc: 'Group targets by cloud provider, hosting ASNs, and subnet boundaries dynamically.' },
    ],
  },
  clients: {
    icon: Users,
    badge: 'MULTI-TENANT CLIENT MANAGEMENT',
    headerSub: 'Manage external clients, isolated asset perimeters, dedicated scan configurations, and scoped access.',
    metrics: [
      { label: 'Client Workspaces', value: 'Unlimited', sub: 'Isolated organizational silos', icon: Users },
      { label: 'Custom Branding', value: 'White-Label', sub: 'Client portal with custom logos', icon: Briefcase },
      { label: 'Role Permissions', value: 'RBAC', sub: 'Auditor, client-viewer, & admin roles', icon: ShieldCheck },
      { label: 'Compliance Reports', value: 'Co-Branded', sub: 'Client-ready executive deliverables', icon: FileSpreadsheet },
    ],
    highlights: [
      { title: 'Multi-Tenant Segmentation', desc: 'Deliver managed penetration testing services with separate scopes, finding boards, and target inventories.' },
      { title: 'White-Labeled Client Portals', desc: 'Give your clients direct view access to their remediations and vulnerability status under your brand.' },
      { title: 'Scoped Engagement Auditing', desc: 'Tie scheduled scans and targets directly to client accounts and contracts.' },
    ],
  },
  engagements: {
    icon: Briefcase,
    badge: 'SECURITY ENGAGEMENT SUITE',
    headerSub: 'Structure penetration tests, manage assessment timelines, track scopes of work, and produce client deliverables.',
    metrics: [
      { label: 'Audit Scopes', value: 'Structured', sub: 'In-scope & out-of-scope boundaries', icon: Briefcase },
      { label: 'Timeline Tracking', value: 'Milestones', sub: 'Start, testing, remediation & retest', icon: Clock },
      { label: 'Finding Workflows', value: 'Full Lifecycle', sub: 'Triaged, validated, remediated', icon: ShieldCheck },
      { label: 'Deliverables', value: 'Automated', sub: 'Audit statements and sign-offs', icon: FileSpreadsheet },
    ],
    highlights: [
      { title: 'Engagement Lifecycle Management', desc: 'Manage pen-testing campaigns from scoping to re-testing with milestones and stakeholder sign-offs.' },
      { title: 'Collaborative Finding Triage', desc: 'Assign vulnerabilities to team members and track remediation progress in real time.' },
      { title: 'Formal Assessment Deliverables', desc: 'Generate verified certificates and statements of security assessment.' },
    ],
  },
};

export function UpgradePrompt({
  featureName,
  description,
  requiredTier = 'pro',
  isSuspended = false,
  className = '',
  compact = false,
  featureKey,
}: UpgradePromptProps) {
  if (isSuspended) {
    return (
      <div className={`p-6 sm:p-8 bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] rounded-2xl text-center flex flex-col items-center justify-center gap-4 max-w-xl mx-auto my-10 shadow-xs ${className}`}>
        <div className="w-14 h-14 rounded-2xl bg-[var(--bg-card)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center shadow-xs">
          <ShieldAlert size={28} />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-black text-[var(--text-primary)] m-0">Organization Suspended</h3>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 max-w-md mx-auto leading-relaxed">
            This organization account has been temporarily suspended. Active security operations and team scanning permissions are restricted.
          </p>
        </div>
        <Link
          href="/dashboard/org-settings?tab=billing"
          className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--sev-critical-text)] text-white hover:opacity-90 transition-opacity no-underline shadow-xs"
        >
          Review Account Status
        </Link>
      </div>
    );
  }

  if (compact) {
    return (
      <div className={`p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between gap-4 shadow-2xs ${className}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center flex-shrink-0">
            <Lock size={15} />
          </div>
          <div>
            <span className="text-xs font-bold text-[var(--text-primary)] block">
              {featureName} <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] ml-1">{requiredTier}</span>
            </span>
            {description && <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">{description}</span>}
          </div>
        </div>
        <Link
          href="/dashboard/org-settings?tab=billing"
          className="text-xs font-bold text-[var(--accent-primary-text)] hover:underline flex items-center gap-1 flex-shrink-0"
        >
          <span>Unlock</span> <ArrowRight size={13} />
        </Link>
      </div>
    );
  }

  // Derive feature key if not passed explicitly
  const normalizedKey = featureKey ?? featureName.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  const meta = FEATURE_CONFIG[normalizedKey] ?? {
    icon: Lock,
    badge: `${requiredTier.toUpperCase()} TIER CAPABILITY`,
    headerSub: description ?? `Access enterprise-grade ${featureName} capabilities by upgrading your organization subscription.`,
    metrics: [
      { label: 'Security Level', value: 'Enterprise', sub: 'Dedicated audit engine', icon: ShieldCheck },
      { label: 'Access Tier', value: requiredTier.toUpperCase(), sub: 'Organization-wide entitlement', icon: Zap },
      { label: 'Export Formats', value: 'PDF & CSV', sub: 'Aggregated deliverables', icon: FileSpreadsheet },
      { label: 'Availability', value: 'Instant', sub: 'Immediate workspace activation', icon: Sparkles },
    ],
    highlights: [
      { title: `Automated ${featureName}`, desc: `Unlock continuous and on-demand execution for all team members.` },
      { title: 'Executive Deliverables', desc: 'Produce compliance-ready reports with unified vulnerability scoring.' },
      { title: 'Full API Integration', desc: 'Trigger operations via REST API, CI/CD pipelines, and webhooks.' },
    ],
  };

  const HeaderIcon = meta.icon;

  return (
    <div className={`p-4 sm:p-6 space-y-6 animate-fadeUp ${className}`}>
      {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <HeaderIcon size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
                  {featureName}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold text-[var(--text-secondary)] shadow-2xs">
                  {meta.badge}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 m-0 leading-normal">
                {meta.headerSub}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/dashboard/org-settings?tab=billing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs no-underline"
            >
              <Zap size={13} className="fill-current" />
              <span>Unlock {featureName}</span>
            </Link>
          </div>
        </div>

        {/* Capability Metrics Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-[var(--border-subtle)]">
          {meta.metrics.map((m, i) => {
            const MetricIcon = m.icon;
            return (
              <div key={i} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
                <div className="flex items-center gap-2 text-[var(--accent-primary)] mb-1">
                  <MetricIcon size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{m.label}</span>
                </div>
                <span className="text-base sm:text-lg font-black text-[var(--text-primary)] block font-mono">{m.value}</span>
                <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">{m.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Upgrade Showcase Box ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-8 sm:p-12 shadow-sm text-center relative overflow-hidden flex flex-col items-center">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-[var(--accent-primary)]/10 blur-3xl pointer-events-none rounded-full" />

        <div className="relative mb-5">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center shadow-xs">
            <Lock size={28} strokeWidth={2.2} />
          </div>
          <span className="absolute -bottom-1 -right-1 p-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] shadow-2xs">
            <Sparkles size={13} />
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] mb-3">
          <span>{requiredTier.toUpperCase()} Plan Required</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
          Unlock Full {featureName} Capabilities
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-xl mx-auto leading-relaxed">
          {description ?? `Upgrade your organization subscription to activate ${featureName} and streamline your security operations.`}
        </p>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mt-8 mb-8 text-left">
          {meta.highlights.map((h, i) => (
            <div key={i} className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-5 h-5 rounded-full bg-[var(--status-success)]/15 text-[var(--status-success)] flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={13} />
                </span>
                <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">{h.title}</h3>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed pl-7">
                {h.desc}
              </p>
            </div>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
          <Link
            href="/dashboard/org-settings?tab=billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-bold transition-all shadow-xs no-underline"
          >
            <span>Upgrade to {requiredTier.toUpperCase()}</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            href="/dashboard/org-settings?tab=billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] text-xs font-bold transition-all no-underline shadow-2xs"
          >
            <span>Compare Organization Tiers</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
