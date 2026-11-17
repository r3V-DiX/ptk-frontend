import { Code2, Globe, Server } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface MetricData {
  assetsScanned: string;
  assetsChange: string;
  findings: string;
  findingsChange: string;
  critical: string;
  criticalChange: string;
  resolved: string;
  resolvedChange: string;
}

export interface TargetRow {
  target: string;
  type: string;
  typeIcon: LucideIcon;
  risk: string;
  riskColor: string;
  status: string;
  statusDot: string;
  isPulsing: boolean;
  updated: string;
}

export const TIMEFRAME_DATA: Record<string, MetricData> = {
  'Last 24 hours': {
    assetsScanned: '842',
    assetsChange: '↑ 8%',
    findings: '184',
    findingsChange: '↑ 4%',
    critical: '3',
    criticalChange: '↓ 50%',
    resolved: '48',
    resolvedChange: '↑ 14%',
  },
  'Last 7 days': {
    assetsScanned: '1,248',
    assetsChange: '↑ 18%',
    findings: '312',
    findingsChange: '↑ 12%',
    critical: '7',
    criticalChange: '↓ 22%',
    resolved: '152',
    resolvedChange: '↑ 38%',
  },
  'Last 30 days': {
    assetsScanned: '4,890',
    assetsChange: '↑ 32%',
    findings: '1,040',
    findingsChange: '↑ 19%',
    critical: '24',
    criticalChange: '↓ 15%',
    resolved: '610',
    resolvedChange: '↑ 52%',
  },
};

export const TARGET_ROWS: TargetRow[] = [
  {
    target: 'api.example.com',
    type: 'API',
    typeIcon: Code2,
    risk: 'Critical',
    riskColor: 'bg-red-500/10 text-red-400 border-red-500/20',
    status: '2 new',
    statusDot: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]',
    isPulsing: true,
    updated: '2h ago',
  },
  {
    target: 'app.example.com',
    type: 'Web App',
    typeIcon: Globe,
    risk: 'High',
    riskColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    status: '1 new',
    statusDot: 'bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.8)]',
    isPulsing: true,
    updated: '4h ago',
  },
  {
    target: 'payments.example.com',
    type: 'Infrastructure',
    typeIcon: Server,
    risk: 'Medium',
    riskColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    status: 'Clean',
    statusDot: 'bg-emerald-400',
    isPulsing: false,
    updated: '6h ago',
  },
  {
    target: 'auth.example.com',
    type: 'API',
    typeIcon: Code2,
    risk: 'Low',
    riskColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    status: 'Clean',
    statusDot: 'bg-emerald-400',
    isPulsing: false,
    updated: '8h ago',
  },
];
