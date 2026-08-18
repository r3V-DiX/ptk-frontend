'use client';

// ─── Copilot — Shared Types, Helpers, Context Data ───────────────────────────

import type { PageKind } from '@/lib/shell/context-engine';

// ─── Data shapes from backend ─────────────────────────────────────────────────
// The backend returns `needs_attention` as a string[] — prose descriptions like
// "nginx:latest: 21 critical vulnerabilities require immediate patching or replacement".
// Frontend consumers (AiSummary, CopilotMessages, CopilotDrawer) parse and display these.
export interface BriefingData {
  score_summary:   string;
  change_reason:   string;
  needs_attention: string[];
  positive_note:   string | null;
  current_score:   number;
  score_delta:     number;
  generated_at:    string;
  model:           string;
}

// ─── Message shape ────────────────────────────────────────────────────────────

export interface SuggestedAction {
  label: string;
  href?: string;         // navigates and closes drawer
  prompt?: string;       // sends as follow-up chat question
}

export interface CopilotAction {
  type?:          string;
  action?:        string;
  url?:           string;
  scan_id?:       string;
  target?:        string;
  targets?:       string[];
  total_targets?: number;
  total?:         number;
  preset?:        string;
  label?:         string;
  message?:       string;
}

export interface Message {
  id:         string;
  role:       'user' | 'ai';
  text:       string;
  briefing?:  BriefingData;
  chat?:      boolean;
  streaming?: boolean;   // true while text is still being revealed
  actions?:   SuggestedAction[];
  action?:    CopilotAction;
}

// ─── Score / severity helpers ─────────────────────────────────────────────────

export const scoreLabel = (s: number) =>
  s >= 90 ? 'Excellent' : s >= 75 ? 'Good' : s >= 60 ? 'Fair' : s >= 40 ? 'Poor' : 'Critical';

export const scoreColor = (s: number) =>
  s >= 90 ? 'var(--score-excellent)' : s >= 75 ? 'var(--score-good)' :
  s >= 60 ? 'var(--score-fair)'      : s >= 40 ? 'var(--score-poor)' : 'var(--score-critical)';

export const sevColor = (sev: string) =>
  ({ critical: 'var(--sev-critical-text)', high: 'var(--sev-high-text)', medium: 'var(--sev-medium-text)', low: 'var(--sev-low-text)' }[sev?.toLowerCase()] ?? 'var(--sev-info-text)');

export const sevBg = (sev: string) =>
  ({ critical: 'var(--sev-critical-bg)', high: 'var(--sev-high-bg)', medium: 'var(--sev-medium-bg)', low: 'var(--sev-low-bg)' }[sev?.toLowerCase()] ?? 'var(--sev-info-bg)');

export const sevBorder = (sev: string) =>
  ({ critical: 'var(--sev-critical-border)', high: 'var(--sev-high-border)', medium: 'var(--sev-medium-border)', low: 'var(--sev-low-border)' }[sev?.toLowerCase()] ?? 'var(--sev-info-border)');

export const sevDot = (sev: string) =>
  ({ critical: 'var(--sev-critical-dot)', high: 'var(--sev-high-dot)', medium: 'var(--sev-medium-dot)', low: 'var(--sev-low-dot)' }[sev?.toLowerCase()] ?? 'var(--sev-info-dot)');

// ─── Context-aware thinking steps per page ────────────────────────────────────

const THINKING_STEPS: Record<PageKind | 'default', string[]> = {
  dashboard:        ['Reviewing latest scans…', 'Comparing historical trends…', 'Checking newly introduced vulnerabilities…', 'Preparing recommendations…'],
  targets:          ['Loading target inventory…', 'Checking scan coverage gaps…', 'Identifying at-risk assets…', 'Ranking by exposure…'],
  'target-detail':  ['Reading target findings…', 'Checking scan history…', 'Evaluating attack surface…', 'Building remediation plan…'],
  findings:         ['Loading open findings…', 'Grouping by severity and asset…', 'Identifying exploitable clusters…', 'Prioritizing remediation order…'],
  'finding-detail': ['Analysing finding context…', 'Looking up CVE data…', 'Checking related findings…', 'Preparing fix guidance…'],
  scans:            ['Reviewing recent scans…', 'Comparing finding deltas…', 'Checking scan coverage…', 'Summarising results…'],
  'scan-detail':    ['Reading scan output…', 'Categorising findings…', 'Comparing with previous scan…', 'Generating insights…'],
  'scan-new':       ['Reviewing available tools…', 'Checking target history…', 'Suggesting optimal preset…', 'Ready to advise…'],
  'bulk-scans':     ['Loading bulk scan results…', 'Aggregating findings…', 'Identifying common patterns…', 'Summarising…'],
  'bulk-scan-detail':['Reading bulk scan data…', 'Comparing targets…', 'Finding critical patterns…', 'Building summary…'],
  'scheduled-scans':['Reviewing schedule coverage…', 'Checking recent runs…', 'Identifying gaps…', 'Suggesting improvements…'],
  reports:          ['Reviewing available reports…', 'Checking completeness…', 'Identifying gaps…', 'Ready to advise…'],
  'report-detail':  ['Reading report content…', 'Checking finding coverage…', 'Evaluating severity balance…', 'Preparing summary…'],
  engagements:      ['Loading engagement data…', 'Reviewing scope…', 'Checking finding status…', 'Preparing overview…'],
  clients:          ['Loading client records…', 'Checking engagement history…', 'Reviewing risk levels…', 'Ready…'],
  tools:            ['Reviewing available tools…', 'Checking tool health…', 'Identifying coverage gaps…', 'Ready to advise…'],
  'tool-detail':    ['Reading tool configuration…', 'Checking recent runs…', 'Evaluating performance…', 'Ready…'],
  profile:          ['Loading profile data…', 'Checking account status…', 'Ready…', 'Ready…'],
  settings:         ['Loading settings…', 'Checking configuration…', 'Ready…', 'Ready…'],
  admin:            ['Loading admin data…', 'Checking system status…', 'Ready…', 'Ready…'],
  other:            ['Loading context…', 'Analysing data…', 'Preparing insights…', 'Ready…'],
  default:          ['Analysing your security posture…', 'Reviewing recent activity…', 'Building recommendations…', 'Preparing response…'],
};

export function getThinkingSteps(kind: PageKind): string[] {
  return THINKING_STEPS[kind] ?? THINKING_STEPS.default;
}

// ─── Page-contextual follow-up prompts ───────────────────────────────────────

const PAGE_PROMPTS: Partial<Record<PageKind, SuggestedAction[]>> = {
  dashboard: [
    { label: 'Why did my score change?',            prompt: 'Explain why my security score changed recently' },
    { label: 'What should I fix first?',             prompt: 'What is the highest priority issue I should address right now?' },
    { label: 'Show newly introduced findings',       prompt: 'Show me findings that were newly introduced in the last scan', href: '/dashboard/findings' },
    { label: 'Generate a remediation plan',          prompt: 'Generate a prioritised remediation plan for my most critical findings' },
  ],
  findings: [
    { label: 'What should I fix first?',             prompt: 'Which finding should I remediate first and why?' },
    { label: 'Explain the highest-risk finding',     prompt: 'Explain the highest-risk finding in detail' },
    { label: 'Show affected assets',                 prompt: 'Which assets are most affected by the current findings?' },
    { label: 'Suggest remediation steps',            prompt: 'Suggest concrete remediation steps for the top critical findings' },
  ],
  targets: [
    { label: 'Which targets have most exposure?',   prompt: 'Which targets have the most critical exposure right now?' },
    { label: 'Targets not scanned recently',         prompt: 'Which targets have not been scanned recently?' },
    { label: 'What services are at risk?',           prompt: 'What services or ports are most commonly at risk across my targets?' },
  ],
  scans: [
    { label: 'Summarise the last scan',              prompt: 'Summarise the most recent scan and its key findings' },
    { label: 'Did any new findings appear?',         prompt: 'Did any new findings appear that were not in previous scans?' },
    { label: 'Identify scan coverage gaps',          prompt: 'Are there any gaps in my scan coverage?' },
  ],
  reports: [
    { label: 'What changed this month?',             prompt: 'What significant security changes happened this month?' },
    { label: 'Key risks for executive summary',      prompt: 'What are the key risks to highlight in an executive summary?' },
    { label: 'Compare with last period',             prompt: 'How does the current security posture compare to last period?' },
  ],
  'target-detail': [
    { label: 'Explain this target\'s risk',          prompt: 'Explain the current risk level for this target' },
    { label: 'Suggest remediation order',            prompt: 'In what order should I remediate findings on this target?' },
    { label: 'When should I rescan?',                prompt: 'When should I run the next scan on this target?' },
  ],
  'scan-detail': [
    { label: 'Summarise this scan',                  prompt: 'Summarise the key findings from this scan' },
    { label: 'What is new vs previous scan?',        prompt: 'What findings are new compared to the previous scan on this target?' },
    { label: 'Generate remediation plan',            prompt: 'Generate a remediation plan for findings from this scan' },
  ],
  'finding-detail': [
    { label: 'Explain the exploitability',           prompt: 'How exploitable is this finding in a real-world scenario?' },
    { label: 'Suggest a fix',                        prompt: 'What is the recommended fix for this finding?' },
    { label: 'Find related findings',                prompt: 'Are there related findings I should be aware of?' },
  ],
};

const DEFAULT_PROMPTS: SuggestedAction[] = [
  { label: 'Analyse my security posture',           prompt: 'Analyse my current security posture and give me a summary' },
  { label: 'What needs attention?',                 prompt: 'What requires my immediate attention?' },
  { label: 'Show recent changes',                   prompt: 'What has changed in my security posture recently?' },
];

export function getPagePrompts(kind: PageKind): SuggestedAction[] {
  return PAGE_PROMPTS[kind] ?? DEFAULT_PROMPTS;
}
