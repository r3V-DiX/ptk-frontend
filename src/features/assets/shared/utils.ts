// src/features/assets/shared/utils.ts
// Shared utilities for Assets module — extracted from duplicated logic
// Only utilities truly duplicated across the codebase

import type { FindingSummary, RiskLabel } from '../types';

/**
 * Risk score calculation weights — single source of truth
 * Matches backend scoring algorithm
 */
export const RISK_WEIGHTS = {
  critical: 18,
  high: 8,
  medium: 3,
  low: 1,
  info: 0.2,
} as const;

/**
 * Calculate risk score from findings — pure function
 * Used by both adapter and any client-side scoring
 */
export function calcRiskScore(findings: FindingSummary): number {
  const penalty =
    findings.critical * RISK_WEIGHTS.critical +
    findings.high * RISK_WEIGHTS.high +
    findings.medium * RISK_WEIGHTS.medium +
    findings.low * RISK_WEIGHTS.low +
    findings.info * RISK_WEIGHTS.info;
  return Math.max(0, Math.round(100 - penalty));
}

/**
 * Get risk label and color from score — pure function
 * Returns token-driven color for theming consistency
 */
export function riskMeta(score: number): { label: RiskLabel; color: string } {
  if (score <= 20) return { label: 'Critical', color: 'var(--sev-critical-text)' };
  if (score <= 45) return { label: 'High', color: 'var(--sev-high-text)' };
  if (score <= 65) return { label: 'Medium', color: 'var(--sev-medium-text)' };
  if (score <= 85) return { label: 'Low', color: 'var(--sev-low-text)' };
  return { label: 'Clean', color: 'var(--accent-primary)' };
}

/**
 * Convert severity counts to FindingSummary — normalizes various input shapes
 */
export function toFindingSummary(input: {
  critical?: number;
  high?: number;
  medium?: number;
  low?: number;
  info?: number;
  total?: number;
}): FindingSummary {
  return {
    critical: input.critical ?? 0,
    high: input.high ?? 0,
    medium: input.medium ?? 0,
    low: input.low ?? 0,
    info: input.info ?? 0,
    total: input.total ?? (input.critical ?? 0) + (input.high ?? 0) + (input.medium ?? 0) + (input.low ?? 0) + (input.info ?? 0),
  };
}

/**
 * Grade to color mapping for portfolio grade card
 * Pure function for score-to-grade conversion
 */
export function scoreToGrade(score: number): { grade: 'A' | 'B' | 'C' | 'D' | 'F'; color: string; bg: string } {
  if (score >= 85) return { grade: 'A', color: 'var(--status-success)', bg: 'color-mix(in srgb, var(--status-success) 12%, transparent)' };
  if (score >= 65) return { grade: 'B', color: 'var(--accent-primary)', bg: 'color-mix(in srgb, var(--accent-primary) 12%, transparent)' };
  if (score >= 45) return { grade: 'C', color: 'var(--sev-medium-text)', bg: 'color-mix(in srgb, var(--sev-medium) 12%, transparent)' };
  if (score >= 20) return { grade: 'D', color: 'var(--sev-high-text)', bg: 'color-mix(in srgb, var(--sev-high) 12%, transparent)' };
  return { grade: 'F', color: 'var(--sev-critical-text)', bg: 'color-mix(in srgb, var(--sev-critical) 12%, transparent)' };
}

/**
 * Get color for risk score — used in severity bars, grade boxes
 */
export function getRiskColor(score: number): string {
  if (score <= 20) return 'var(--sev-critical)';
  if (score <= 45) return 'var(--sev-high)';
  if (score <= 65) return 'var(--sev-medium)';
  if (score <= 85) return 'var(--sev-low)';
  return 'var(--status-success)';
}

/**
 * Get background color for risk score (subtle)
 */
export function getRiskBg(score: number): string {
  if (score <= 20) return 'var(--sev-critical-bg)';
  if (score <= 45) return 'var(--sev-high-bg)';
  if (score <= 65) return 'var(--sev-medium-bg)';
  if (score <= 85) return 'var(--sev-low-bg)';
  return 'var(--status-success-bg, color-mix(in srgb, var(--status-success) 12%, transparent))';
}

/**
 * Get border color for risk score
 */
export function getRiskBorder(score: number): string {
  if (score <= 20) return 'var(--sev-critical-border)';
  if (score <= 45) return 'var(--sev-high-border)';
  if (score <= 65) return 'var(--sev-medium-border)';
  if (score <= 85) return 'var(--sev-low-border)';
  return 'var(--status-success-border, var(--status-success))';
}

/**
 * Format scan count with pluralization
 */
export function formatScanCount(count: number): string {
  return `${count} scan${count !== 1 ? 's' : ''}`;
}

/**
 * Format finding count with pluralization
 */
export function formatFindingCount(count: number): string {
  return `${count} finding${count !== 1 ? 's' : ''}`;
}

/**
 * Get asset type display label
 */
export function getAssetTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    domain: 'Domain',
    subdomain: 'Subdomain',
    ip: 'IP',
    ipv6: 'IPv6',
    url: 'URL',
    cidr: 'CIDR',
  };
  return labels[type] ?? type;
}

/**
 * Get asset type icon name (for lucide-react)
 */
export function getAssetTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    domain: 'Globe',
    subdomain: 'Globe',
    ip: 'Server',
    ipv6: 'Server',
    url: 'Link',
    cidr: 'Network',
  };
  return icons[type] ?? 'Globe';
}

/**
 * Check if asset type is IP-based
 */
export function isIpType(type: string): boolean {
  return type === 'ip' || type === 'ipv6';
}

/**
 * Debounce helper for search input
 */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Simple deep clone for state immutability
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Generate unique ID for client-side keys
 */
export function generateId(prefix = 'asset'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}