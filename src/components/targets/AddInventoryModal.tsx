'use client';
// src/components/targets/AddInventoryModal.tsx

import React, {
  useState, useEffect, useCallback, useMemo, useRef,
} from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { ptkClient } from '@/lib/api/client';
import {
  extractApiError, extractValidationErrors,
  getBillingRecoveryAction, type RecoveryAction,
} from '@/lib/utils/api-error';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import {
  Target, Globe, Server as ServerIcon, Network as CidrIcon,
  Layers as LayersIcon, AppWindow as UrlIcon,
  Folder as FolderIcon, Crosshair as TargetIcon,
  Plus, X, Shield, Check, ArrowRight, ArrowLeft,
  TriangleAlert as Warning, Info, Clipboard, Search as SearchIcon,
  Tag as TagIcon, FileText, FolderGit2 as FolderGit2Icon,
  CheckCircle, ExternalLink as ArrowSquareOut,
  Wrench, Rocket as RocketLaunch,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

type AssetType = 'domain' | 'subdomain' | 'ip' | 'cidr' | 'url';
type Mode = 'asset' | 'group';

interface DetectResult {
  state: 'empty' | 'ok' | 'error' | 'pending';
  type?: AssetType;
  value?: string;
  msg?: string;
  fix?: { label: string; value: string };
  hint?: { msg: string; label: string; value: string };
  warn?: string;
  apex?: string;
}

interface Props {
  groups: ApiTarget[];
  initialMode?: Mode;
  initialHost?: string;
  preselectedGroup?: ApiTarget | null;
  onClose: () => void;
  onCreated: (t: ApiTarget) => void;
}

// ─── Detection (display only - does not change what gets sent) ───────────────

const SUFFIX2 = new Set([
  'co.uk','org.uk','ac.uk','gov.uk','com.au','net.au','org.au',
  'co.in','org.in','net.in','co.jp','com.br','co.nz','co.za',
  'com.sg','com.mx','com.tr',
]);

function ipParts(s: string): number[] | null {
  const p = s.split('.');
  if (p.length !== 4) return null;
  const n = p.map(x => /^\d{1,3}$/.test(x) ? +x : NaN);
  return n.some(x => isNaN(x) || x > 255) ? null : n;
}

function hostCheck(raw: string): { err?: string; h?: string; apex?: string; isApex?: boolean } {
  const h = raw.toLowerCase().replace(/\.$/, '');
  if (h.length > 253) return { err: 'That address is too long.' };
  const labels = h.split('.');
  if (labels.length < 2) return { err: 'Add the full address, including the ending, like acme.com.' };
  for (const l of labels) {
    if (!l) return { err: 'There is an empty part between two dots.' };
    if (l.length > 63) return { err: 'One part of the address is longer than 63 characters.' };
    if (!/^[a-z0-9-]+$/.test(l)) return { err: 'Use only letters, numbers, dots and hyphens.' };
    if (l.startsWith('-') || l.endsWith('-')) return { err: "A part of the address can't start or end with a hyphen." };
  }
  if (!/^[a-z]{2,63}$/.test(labels[labels.length - 1])) return { err: "The ending (like .com) doesn't look right." };
  const apexLen = SUFFIX2.has(labels.slice(-2).join('.')) ? 3 : 2;
  if (labels.length < apexLen) return { err: 'Add the full domain.' };
  return { h, apex: labels.slice(-apexLen).join('.'), isApex: labels.length === apexLen };
}

function detectDisplay(raw: string): DetectResult {
  const s = raw.trim();
  if (!s) return { state: 'empty' };
  if (/\s/.test(s)) return { state: 'error', msg: 'Remove the spaces.' };

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) {
    if (!/^https?:\/\//i.test(s)) return { state: 'error', msg: 'Only http:// or https:// links are supported.' };
    let u: URL;
    try { u = new URL(s); } catch { return { state: 'error', msg: "That link isn't complete. Try https://app.acme.com/login." }; }
    if (u.username || u.password) return { state: 'error', msg: 'Remove the username and password from the link.' };
    const hn = u.hostname.toLowerCase();
    if (!ipParts(hn)) { const hc = hostCheck(hn); if (hc.err) return { state: 'error', msg: hc.err }; }
    const bare = u.pathname === '/' && !u.search;
    return {
      state: 'ok', type: 'url',
      value: bare ? u.origin : u.origin + u.pathname + u.search,
      hint: bare ? { msg: `No page path in this link.`, label: `Use ${hn} instead`, value: hn } : undefined,
    };
  }
  if ((s.match(/:/g) || []).length >= 2) return { state: 'error', msg: "IPv6 addresses aren't supported yet. Use an IPv4 address." };
  const m = s.match(/^([\d.]+)\/(\d{1,3})$/);
  if (m) {
    const n = ipParts(m[1]); const p = +m[2];
    if (!n) return { state: 'error', msg: "The address before the / isn't valid. Each of the four numbers must be 0-255." };
    if (p > 32) return { state: 'error', msg: 'The number after the / must be between 0 and 32.' };
    const count = 2 ** (32 - p);
    return { state: 'ok', type: 'cidr', value: `${m[1]}/${p}`, warn: p < 16 ? `That's ${count.toLocaleString()} addresses - scans of large ranges take longer.` : undefined };
  }
  if (/^[\d.]+$/.test(s)) {
    const n = ipParts(s);
    if (!n) return { state: 'error', msg: "That IP address isn't valid. It needs four numbers from 0 to 255." };
    if (n[0] === 127) return { state: 'error', msg: "Loopback addresses (127.x.x.x) can't be scanned." };
    if (n[0] === 0) return { state: 'error', msg: "That address can't be scanned." };
    return { state: 'ok', type: 'ip', value: s };
  }
  if (/^[^/]+:\d+$/.test(s)) {
    const host = s.split(':')[0];
    return { state: 'error', msg: "You don't need the port number.", fix: { label: `Use ${host}`, value: host } };
  }
  if (s.includes('/')) return { state: 'error', msg: 'This looks like a page address.', fix: { label: 'Add https:// to test it as a web app', value: 'https://' + s.replace(/^\/+/, '') } };
  const hc = hostCheck(s);
  if (hc.err) return { state: 'error', msg: hc.err };
  const isApex = hc.isApex!;
  return {
    state: 'ok', type: isApex ? 'domain' : 'subdomain', value: hc.h, apex: hc.apex,
    hint: !isApex ? { msg: `Want everything under ${hc.apex}?`, label: `Use ${hc.apex} instead`, value: hc.apex! } : undefined,
  };
}

// Same logic the old code used - drives the payload `type` field
function detectType(host: string): AssetType {
  const h = host.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!h) return 'domain';
  if (/^[\d.:]+\/\d+$/.test(h)) return 'cidr';
  if (/\//.test(h)) return 'url';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return 'ip';
  const dots = (h.match(/\./g) ?? []).length;
  if (dots >= 2) return 'subdomain';
  return 'domain';
}

// ─── Type metadata ───────────────────────────────────────────────────────────

const TYPE_META: Record<AssetType, { label: string; badge: string; checks: string[]; Icon: React.ComponentType<{ size?: number }> }> = {
  domain: {
    label: 'Website domain', badge: 'DOMAIN',
    checks: ['Discovers subdomains and DNS records', 'Maps exposed ports and services', 'Checks TLS, security headers and email spoofing'],
    Icon: Globe,
  },
  subdomain: {
    label: 'Subdomain / host', badge: 'HOST',
    checks: ['Scans open ports and running services', 'Tests the TLS certificate and security headers', 'Looks for known vulnerabilities (CVEs)'],
    Icon: ServerIcon,
  },
  ip: {
    label: 'Server IP', badge: 'IP',
    checks: ['Maps every open port on the server', 'Identifies services and their versions', 'Flags risky services left exposed'],
    Icon: CidrIcon,
  },
  cidr: {
    label: 'Network range', badge: 'CIDR',
    checks: ['Finds which addresses in the range are live', 'Maps ports on every live host', 'Highlights risky services across the network'],
    Icon: LayersIcon,
  },
  url: {
    label: 'Web app URL', badge: 'URL',
    checks: ['Crawls the app starting from this page', 'Tests for injection and XSS flaws', 'Checks login, cookies and security headers'],
    Icon: UrlIcon,
  },
};

const GROUP_CHECKS = [
  'Everything under the main domain',
  'Subdomains, IPs and ranges you add later',
  'One combined score and report',
];

const EMPTY_CHECKS = [
  'Detects what kind of address you entered',
  'Shows what will be checked on it',
  'Adapts every scan to that type',
];

// ─── SVG diagrams ────────────────────────────────────────────────────────────

function ArtSvg({ type, val, reduced }: { type: AssetType | 'group' | 'empty'; val: string; reduced: boolean }) {
  const dur = reduced ? '0.001ms' : undefined;

  const ND = ({ i, children }: { i: number; children: React.ReactNode }) => (
    <g style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: `atm-pop 0.45s cubic-bezier(0.3,1.4,0.5,1) both ${reduced ? '' : `${i * 70 + 80}ms`}` }}>{children}</g>
  );
  const LN = ({ d, i }: { d: string; i: number }) => (
    <path d={d} stroke="#a5a8f0" strokeWidth={1.6} fill="none" strokeDasharray="1" strokeDashoffset="1"
      style={{ animation: `atm-draw 0.8s cubic-bezier(0.4,0,0.2,1) forwards ${reduced ? '' : `${i * 90 + 180}ms`}` }} />
  );
  const Box = ({ x, y, w, h, cls, i, text, tcls }: { x: number; y: number; w: number; h: number; cls?: string; i: number; text?: string; tcls?: string }) => {
    const fill = cls === 'main' ? '#4f46e5' : cls === 'soft' ? '#eef0ff' : cls === 'dash' ? '#fff' : '#fff';
    const stroke = cls === 'main' ? 'none' : '#c9ccf6';
    const dash = cls === 'dash' ? '4 4' : undefined;
    return (
      <ND i={i}>
        <rect x={x} y={y} width={w} height={h} rx={9} fill={fill} stroke={stroke} strokeWidth={1.4} strokeDasharray={dash} />
        {text && <text x={x + w / 2} y={y + h / 2} fontSize={tcls === 's' ? 10.5 : 11.5} fill={cls === 'main' ? '#fff' : tcls === 's' ? '#677091' : '#121832'} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui">{text.length > 14 ? text.slice(0, 13) + '…' : text}</text>}
      </ND>
    );
  };

  const svgStyle = { width: '100%', height: '100%', maxHeight: 220 };

  if (type === 'domain') return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <LN d="M140 50 C140 78 56 76 56 104" i={1} /><LN d="M140 50 V104" i={2} /><LN d="M140 50 C140 78 224 76 224 104" i={3} />
      <LN d="M56 132 V150" i={4} /><LN d="M140 132 V150" i={5} /><LN d="M224 132 V150" i={6} />
      <Box x={60} y={16} w={160} h={34} cls="main" i={0} text={val.length > 20 ? val.slice(0, 19) + '…' : val} tcls="w" />
      <Box x={16} y={104} w={80} h={28} i={1} text="www." /><Box x={100} y={104} w={80} h={28} i={2} text="api." /><Box x={184} y={104} w={80} h={28} i={3} text="mail." />
      <Box x={28} y={150} w={56} h={24} cls="soft" i={4} text="DNS" tcls="s" /><Box x={112} y={150} w={56} h={24} cls="soft" i={5} text="Ports" tcls="s" /><Box x={196} y={150} w={56} h={24} cls="soft" i={6} text="TLS" tcls="s" />
    </svg>
  );
  if (type === 'subdomain') return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <LN d="M176 41 H206" i={2} /><LN d="M176 77 H206" i={3} /><LN d="M176 77 C192 77 190 113 206 113" i={4} /><LN d="M120 92 V140" i={5} />
      <ND i={0}><rect x={64} y={26} width={112} height={30} rx={8} fill="#fff" stroke="#c9ccf6" strokeWidth={1.4} /><circle cx={80} cy={41} r={3.5} fill="#22a35a" /><rect x={92} y={38} width={56} height={6} rx={3} fill="#e3e5f3" /></ND>
      <ND i={1}><rect x={64} y={62} width={112} height={30} rx={8} fill="#fff" stroke="#c9ccf6" strokeWidth={1.4} /><circle cx={80} cy={77} r={3.5} fill="#22a35a" /><rect x={92} y={74} width={40} height={6} rx={3} fill="#e3e5f3" /></ND>
      <Box x={206} y={28} w={58} h={26} cls="soft" i={2} text="443" tcls="s" /><Box x={206} y={64} w={58} h={26} cls="soft" i={3} text="80" tcls="s" /><Box x={206} y={100} w={58} h={26} cls="soft" i={4} text="8443" tcls="s" />
      <Box x={30} y={140} w={180} h={32} cls="main" i={5} text={val.length > 22 ? val.slice(0, 21) + '…' : val} tcls="w" />
    </svg>
  );
  if (type === 'ip') return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <LN d="M85 90 H78" i={1} /><LN d="M195 90 H202" i={2} /><LN d="M140 72 V40" i={3} /><LN d="M140 108 V146" i={4} />
      <Box x={85} y={72} w={110} h={36} cls="main" i={0} text={val} tcls="w" />
      <Box x={14} y={77} w={64} h={26} cls="soft" i={1} text="22 SSH" tcls="s" /><Box x={202} y={77} w={64} h={26} cls="soft" i={2} text="443 TLS" tcls="s" />
      <Box x={108} y={14} w={64} h={26} cls="soft" i={3} text="80 HTTP" tcls="s" /><Box x={100} y={146} w={80} h={26} cls="soft" i={4} text="3306 SQL" tcls="s" />
    </svg>
  );
  if (type === 'cidr') {
    const liveSet = new Set([2,5,9,12,19,22,27,30]);
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const k = r * 8 + c;
        const isLive = liveSet.has(k);
        cells.push(
          <ND key={k} i={k}>
            <rect x={47 + c * 24} y={18 + r * 24} width={18} height={18} rx={5}
              fill={isLive ? '#4f46e5' : '#eef0f8'} />
          </ND>
        );
      }
    }
    return (
      <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
        {cells}
        <Box x={50} y={122} w={180} h={30} cls="main" i={12} text={val.length > 22 ? val.slice(0, 21) + '…' : val} tcls="w" />
        <ND i={13}><text x={140} y={172} fontSize={10.5} fill="#677091" textAnchor="middle" dominantBaseline="central" fontFamily="system-ui">network range</text></ND>
      </svg>
    );
  }
  if (type === 'url') return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <ND i={0}>
        <rect x={36} y={14} width={208} height={150} rx={12} fill="#fff" stroke="#d5d8ea" strokeWidth={1.4} />
        <path d="M48 14 h184 a12 12 0 0 1 12 12 v14 h-208 v-14 a12 12 0 0 1 12 -12z" fill="#f3f4fa" />
        <circle cx={52} cy={27} r={3} fill="#d5d8ea" /><circle cx={62} cy={27} r={3} fill="#d5d8ea" /><circle cx={72} cy={27} r={3} fill="#d5d8ea" />
        <rect x={84} y={19} width={150} height={16} rx={8} fill="#fff" stroke="#e1e3ef" />
        <text x={159} y={27.5} fontSize={9.5} textAnchor="middle" dominantBaseline="central" fill="#121832" fontFamily="monospace">{val.length > 26 ? val.slice(0, 25) + '…' : val}</text>
      </ND>
      <ND i={1}>
        <rect x={60} y={56} width={90} height={8} rx={4} fill="#e3e5f3" />
        <rect x={60} y={74} width={150} height={22} rx={6} fill="#fff" stroke="#c9ccf6" strokeWidth={1.4} />
        <rect x={60} y={104} width={150} height={22} rx={6} fill="#fff" stroke="#c9ccf6" strokeWidth={1.4} />
      </ND>
      <ND i={2}><rect x={60} y={134} width={64} height={18} rx={6} fill="#4f46e5" /></ND>
      <ND i={3}>
        <circle cx={206} cy={120} r={18} fill="rgba(238,240,255,.85)" stroke="#4f46e5" strokeWidth={2.5} />
        <path d="M219 133 L232 146" stroke="#4f46e5" strokeWidth={3.5} strokeLinecap="round" />
      </ND>
    </svg>
  );
  if (type === 'group') return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <ND i={0}>
        <path d="M40 40 h62 l12 14 h126 a10 10 0 0 1 10 10 v96 a10 10 0 0 1 -10 10 h-200 a10 10 0 0 1 -10 -10 v-110 a10 10 0 0 1 10 -10 z" fill="#f7f7ff" stroke="#c9ccf6" strokeWidth={1.4} />
      </ND>
      <LN d="M140 106 C140 118 75 116 75 128" i={2} /><LN d="M140 106 V128" i={3} /><LN d="M140 106 C140 118 205 116 205 128" i={4} />
      <Box x={60} y={72} w={160} h={34} cls="main" i={1} text={val.length > 20 ? val.slice(0, 19) + '…' : val} tcls="w" />
      <Box x={44} y={128} w={62} h={26} cls="dash" i={3} text="+ host" tcls="s" /><Box x={109} y={128} w={62} h={26} cls="dash" i={4} text="+ IP" tcls="s" /><Box x={174} y={128} w={62} h={26} cls="dash" i={5} text="+ range" tcls="s" />
    </svg>
  );
  // empty
  return (
    <svg viewBox="0 0 280 186" style={svgStyle} aria-hidden>
      <ND i={0}>
        <circle cx={140} cy={80} r={46} fill="#fff" stroke="#c9ccf6" strokeWidth={1.4} strokeDasharray="4 4" />
        <circle cx={140} cy={80} r={14} fill="#eef0ff" />
      </ND>
      <LN d="M140 30 V58" i={1} /><LN d="M140 102 V130" i={2} /><LN d="M90 80 H118" i={3} /><LN d="M162 80 H190" i={4} />
      <text x={140} y={164} fontSize={10.5} fill="#677091" textAnchor="middle" dominantBaseline="central" fontFamily="system-ui">your preview appears here</text>
    </svg>
  );
  void dur;
}

// ─── Journey step ─────────────────────────────────────────────────────────────

type StepStatus = 'done' | 'active' | 'later';

function JourneyStep({ label, num, status, isLater }: { label: string; num: number; status: StepStatus; isLater?: boolean }) {
  const baseRing = 'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2 transition-all duration-300 relative shrink-0';
  let dotCls = baseRing;
  let dotContent: React.ReactNode = <span className="leading-none">{num}</span>;
  let textCls = 'text-[12.5px] font-semibold transition-colors duration-300 whitespace-nowrap leading-none';

  if (status === 'done') {
    dotCls += ' bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-[0_2px_8px_-2px_rgba(79,70,229,0.5)]';
    textCls += ' text-[var(--text-primary)]';
    dotContent = <Check size={12} strokeWidth={3} className="shrink-0" />;
  } else if (status === 'active') {
    dotCls += ' border-[var(--accent-primary)] text-[var(--accent-primary)] bg-white';
    textCls += ' text-[var(--accent-primary)] font-bold';
  } else if (isLater) {
    dotCls += ' border-dashed border-[var(--border-default)] text-[var(--text-muted)] bg-transparent';
    textCls += ' text-[var(--text-muted)]';
  } else {
    dotCls += ' border-[var(--border-default)] text-[var(--text-muted)] bg-white';
    textCls += ' text-[var(--text-muted)]';
  }

  return (
    <span className="inline-flex items-center gap-2 shrink-0 self-center">
      <span className={dotCls}>
        {dotContent}
        {status === 'active' && (
          <span className="absolute inset-[-4px] rounded-full border-2 border-[var(--accent-primary)] opacity-0 pointer-events-none"
            style={{ animation: 'atm-ripple 1.1s ease-out 1 forwards' }} />
        )}
      </span>
      <span className={textCls}>{label}</span>
    </span>
  );
}

function JourneyLine({ filled, dashed }: { filled?: boolean; dashed?: boolean }) {
  return (
    <span className={`flex-1 min-w-[14px] max-w-[72px] mx-2 self-center shrink-0 ${dashed ? 'border-t-2 border-dashed border-[var(--border-default)] h-0' : 'h-0.5 rounded-sm bg-[var(--border-default)] overflow-hidden relative'}`}>
      {!dashed && (
        <span className="absolute inset-0 rounded-sm transition-transform duration-500 origin-left"
          style={{ background: 'linear-gradient(90deg, var(--accent-primary), #818cf8)', transform: filled ? 'scaleX(1)' : 'scaleX(0)' }} />
      )}
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AddInventoryModal({
  groups,
  initialMode = 'asset',
  initialHost,
  preselectedGroup,
  onClose,
  onCreated,
}: Props) {
  const { isPlatformAdmin } = useAuth();
  const reduced = useReducedMotion();
  const trapRef = useFocusTrap(true);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);
  const [done, setDone] = useState(false);
  const [createdTarget, setCreatedTarget] = useState<ApiTarget | null>(null);
  const [confirm, setConfirm] = useState(false);

  // Asset fields - same names as before so payload derivation is unchanged
  const isInitialIp = Boolean(initialHost && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(initialHost));
  const isInitialCidr = Boolean(initialHost && initialHost.includes('/'));
  const defaultAssetType: AssetType = isInitialIp ? 'ip' : (isInitialCidr ? 'cidr' : 'domain');
  const [assetType, setAssetType] = useState<AssetType>(defaultAssetType);
  const [aHost, setAHost] = useState(initialHost || '');
  const [aGroupId, setAGroupId] = useState(preselectedGroup?.id ?? '');
  const [aLabel, setALabel] = useState('');
  const [aTags, setATags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Group fields - same names as before
  const [gHost, setGHost] = useState('');
  const [gName, setGName] = useState('');

  const addrInputRef = useRef<HTMLInputElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);
  const errTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [displayDet, setDisplayDet] = useState<DetectResult>({ state: 'empty' });
  const [pendingDet, setPendingDet] = useState<DetectResult | null>(null);

  // Sync detection with aHost
  useEffect(() => {
    const raw = mode === 'asset' ? aHost : gHost;
    if (!raw.trim()) { setDisplayDet({ state: 'empty' }); setPendingDet(null); return; }
    const d = detectDisplay(raw);
    if (d.state === 'error') {
      if (errTimerRef.current) clearTimeout(errTimerRef.current);
      setPendingDet(d);
      errTimerRef.current = setTimeout(() => { setDisplayDet(d); setPendingDet(null); }, 500);
    } else {
      if (errTimerRef.current) { clearTimeout(errTimerRef.current); errTimerRef.current = null; }
      setPendingDet(null);
      setDisplayDet(d);
      if (d.state === 'ok' && d.type) setAssetType(d.type);
    }
    return () => { if (errTimerRef.current) clearTimeout(errTimerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aHost, gHost, mode]);

  useEffect(() => {
    if (initialHost) {
      setAHost(initialHost);
      if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(initialHost)) setAssetType('ip');
      else if (initialHost.includes('/')) setAssetType('cidr');
    }
  }, [initialHost]);

  useEffect(() => {
    if (preselectedGroup) { setMode('asset'); setAGroupId(preselectedGroup.id); }
  }, [preselectedGroup]);

  const switchMode = (m: Mode) => {
    setMode(m); setError(''); setFieldErrors({}); setRecoveryAction(null);
    setConfirm(false);
  };

  // ── Dirty check ────────────────────────────────────────────────────────────
  const isDirty = useCallback(() => {
    if (done) return false;
    if (mode === 'asset') return !!(aHost.trim() || aLabel.trim() || aTags.length || tagInput.trim());
    return !!(gHost.trim() || gName.trim());
  }, [done, mode, aHost, aLabel, aTags, tagInput, gHost, gName]);

  const requestClose = useCallback(() => {
    if (saving) return;
    if (isDirty()) { setConfirm(true); } else onClose();
  }, [saving, isDirty, onClose]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirm) { setConfirm(false); return; }
        requestClose();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [requestClose, confirm]);

  // ── Suggested group ────────────────────────────────────────────────────────
  const suggestedGroupId = useMemo(() => {
    if (displayDet.state !== 'ok') return null;
    const host = aHost.trim().toLowerCase();
    const match = groups.find(g => host === g.host || host.endsWith('.' + g.host));
    return match?.id ?? null;
  }, [displayDet.state, aHost, groups]);

  // ── Tag management ─────────────────────────────────────────────────────────
  const addTag = useCallback((raw: string) => {
    // No format restrictions - same as old code which only split/trimmed
    const t = raw.trim();
    if (!t || aTags.includes(t)) return false;
    setATags(prev => [...prev, t]);
    return true;
  }, [aTags]);

  const removeTag = useCallback((t: string) => {
    setATags(prev => prev.filter(x => x !== t));
  }, []);

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim() && addTag(tagInput)) setTagInput('');
    } else if (e.key === 'Backspace' && !tagInput && aTags.length) {
      removeTag(aTags[aTags.length - 1]);
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────────

  // GROUP - payload identical to old submitGroup()
  const submitGroup = async () => {
    const h = gHost.trim();
    if (!h) { setError('Root domain is required'); return; }
    setSaving(true); setError(''); setRecoveryAction(null);
    try {
      const res = await ptkClient.post('/api/v2/targets', {
        host: h,
        name: gName.trim() || null,
        is_group: true,
      });
      const t = res.data as ApiTarget;
      onCreated(t);           // fires toast + updates parent state - same timing as before
      setCreatedTarget(t);
      setDone(true);
    } catch (e: unknown) {
      setError(extractApiError(e, 'Failed to create group'));
      setRecoveryAction(getBillingRecoveryAction(e));
    } finally { setSaving(false); }
  };

  // ASSET - payload identical to old submitAsset()
  const submitAsset = async () => {
    const h = aHost.trim();
    if (!h) { setError('Target host or IP address is required'); setFieldErrors({ host: 'Target host or IP address is required' }); return; }
    setSaving(true); setError(''); setFieldErrors({}); setRecoveryAction(null);
    try {
      // Flush tagInput into aTags before sending
      const finalTags = tagInput.trim() ? [...aTags, tagInput.trim()] : aTags;
      const res = await ptkClient.post('/api/v2/targets', {
        host: h,
        name: aLabel.trim() || null,
        tags: finalTags,
        is_group: false,
        parent_id: aGroupId || null,
        type: detectType(h),   // same logic as old code's detectType()
      });
      const t = res.data as ApiTarget;
      onCreated(t);           // fires toast + updates parent state - same timing as before
      setCreatedTarget(t);
      setDone(true);
    } catch (e: unknown) {
      const fe = extractValidationErrors(e);
      setFieldErrors(fe);
      setError(fe.host ? '' : extractApiError(e, 'Failed to add asset'));
      setRecoveryAction(getBillingRecoveryAction(e));
    } finally { setSaving(false); }
  };

  const handleSubmit = () => { if (saving || done || confirm) return; mode === 'group' ? submitGroup() : submitAsset(); };

  // ── Journey state ──────────────────────────────────────────────────────────
  const addrOk = displayDet.state === 'ok' && (mode === 'asset' ? !!aHost.trim() : !!gHost.trim());
  const steps: { label: string; status: StepStatus }[] = done
    ? [
        { label: mode === 'asset' ? 'Address' : 'Address', status: 'done' },
        { label: 'Details', status: 'done' },
        { label: mode === 'asset' ? 'Add' : 'Create', status: 'done' },
      ]
    : [
        { label: mode === 'asset' ? 'Address' : 'Address', status: addrOk ? 'done' : 'active' },
        { label: 'Details', status: addrOk ? 'active' : 'later' as StepStatus },
        { label: mode === 'asset' ? 'Add' : 'Create', status: addrOk ? 'active' : 'later' as StepStatus },
      ];

  const laterSteps = mode === 'asset'
    ? [{ label: done ? 'Next steps' : 'Verify ownership' }, { label: 'First scan' }, { label: 'Fix by risk' }]
    : [{ label: done ? 'Next steps' : 'Add assets' }, { label: 'Verify domain' }, { label: 'One score' }];

  const progressPct = done ? 100 : !addrOk ? 0 : 66;

  // ── Preview card data ──────────────────────────────────────────────────────
  const artType: AssetType | 'group' | 'empty' = done
    ? (mode === 'group' ? 'group' : (assetType || 'empty'))
    : (displayDet.state === 'ok' ? (mode === 'group' ? 'group' : (displayDet.type || 'empty')) : 'empty');

  const artVal = done
    ? (mode === 'group' ? gHost.trim() : aHost.trim())
    : (displayDet.state === 'ok' ? (mode === 'group' ? gHost.trim() : aHost.trim()) : '');

  const previewChecks = artType === 'empty' ? EMPTY_CHECKS : artType === 'group' ? GROUP_CHECKS : TYPE_META[artType].checks;
  const previewBadge = artType === 'empty' ? null : artType === 'group' ? 'Project' : TYPE_META[artType].badge;
  const isReady = done || addrOk;
  const selectedGroup = groups.find(g => g.id === aGroupId);

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Keyframes injected once */}
      <style>{`
        @keyframes atm-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
        @keyframes atm-draw { to { stroke-dashoffset: 0; } }
        @keyframes atm-ripple { from { opacity: 0.5; transform: scale(1); } to { opacity: 0; transform: scale(1.9); } }
        @keyframes atm-chip { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: scale(1); } }
        @keyframes atm-dlg { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes atm-scrim { from { opacity: 0; } to { opacity: 1; } }
        @keyframes atm-tip { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes atm-shake { 20%,60% { transform: translateX(-5px); } 40%,80% { transform: translateX(5px); } }
        @keyframes atm-spin { to { transform: rotate(360deg); } }
        @keyframes atm-arc { to { stroke-dashoffset: 0; } }
        .atm-shake { animation: atm-shake 0.32s ease; }
        @keyframes pay-ripple {
          0% { transform: scale(0.8); opacity: 0.85; }
          60% { opacity: 0.35; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes pay-pop {
          0% { transform: scale(0); opacity: 0; }
          55% { transform: scale(1.12); opacity: 1; }
          75% { transform: scale(0.96); }
          90% { transform: scale(1.02); }
          100% { transform: scale(1); }
        }
        @keyframes pay-circle-draw {
          0% { stroke-dashoffset: 100; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pay-check-draw {
          0% { stroke-dashoffset: 100; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pay-glow {
          0% { filter: drop-shadow(0 0 0 rgba(22, 163, 74, 0)); }
          50% { filter: drop-shadow(0 4px 14px rgba(22, 163, 74, 0.38)); }
          100% { filter: drop-shadow(0 2px 8px rgba(22, 163, 74, 0.22)); }
        }
        @keyframes pay-spark {
          0% { transform: translate(0, 0) scale(0); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(1); opacity: 0; }
        }
      `}</style>

      {/* Scrim */}
      <div
        onClick={e => { if (e.target === e.currentTarget) requestClose(); }}
        className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6"
        style={{
          background: 'rgba(17,22,40,.45)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          animation: reduced ? undefined : 'atm-scrim 0.3s ease both',
        }}
      >
        {/* Dialog */}
        <div
          ref={trapRef as React.Ref<HTMLDivElement>}
          role="dialog"
          aria-modal="true"
          aria-labelledby="atm-title"
          className="relative flex flex-col w-full bg-[var(--bg-card)] border border-[var(--border-default)] rounded-3xl overflow-hidden"
          style={{
            maxWidth: 1040,
            height: 'min(800px, calc(100vh - 80px))',
            boxShadow: '0 1px 2px rgba(18,24,50,.06), 0 30px 80px -24px rgba(18,24,50,.5)',
            animation: reduced ? undefined : 'atm-dlg 0.45s cubic-bezier(0.2,0.8,0.2,1) both',
          }}
        >
          {/* ── Header ──────────────────────────────────────────────────── */}
          <header className="flex-shrink-0" style={{ background: 'linear-gradient(180deg,#f6f6ff 0%,#fff 100%)' }}>
            <div className="flex items-center gap-4 px-6 pt-5 pb-3">
              {/* Brand mark */}
              <span className="w-11 h-11 rounded-[13px] flex items-center justify-center flex-shrink-0 text-white"
                style={{ background: 'linear-gradient(135deg,#6366f1,#4338ca)', boxShadow: '0 6px 16px -6px rgba(79,70,229,.7)' }}>
                <Target size={20} />
              </span>

              {/* Title */}
              <div className="min-w-0 flex-1">
                <h2 id="atm-title" className="text-[19px] font-black text-[var(--text-primary)] leading-tight tracking-tight m-0">
                  Add a target
                </h2>
                <p className="text-[13px] text-[var(--text-muted)] m-0 mt-0.5 hidden sm:block leading-normal">
                  A target is anything you own that's reachable online. Pentoolkit checks it for weaknesses.
                </p>
              </div>

              {/* Mode toggle */}
              <div
                role="radiogroup"
                aria-label="What are you adding?"
                className="relative grid grid-cols-2 gap-0.5 p-1 rounded-[13px] flex-shrink-0"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}
              >
                {/* Sliding thumb */}
                <span className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-[10px] pointer-events-none transition-transform duration-[0.38s] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] bg-white"
                  style={{
                    left: 4,
                    boxShadow: '0 1px 2px rgba(18,24,50,.08), 0 4px 12px -6px rgba(18,24,50,.2)',
                    transform: mode === 'group' ? 'translateX(calc(100% + 2px))' : 'none',
                  }} />
                {(['asset', 'group'] as Mode[]).map(m => (
                  <button key={m} type="button" role="radio" aria-checked={mode === m}
                    onClick={() => switchMode(m)}
                    className={`relative z-10 inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[10px] text-[13px] font-semibold transition-colors duration-300 cursor-pointer whitespace-nowrap ${mode === m ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                    {m === 'asset' ? <TargetIcon size={16} /> : <FolderIcon size={16} />}
                    {m === 'asset' ? 'One asset' : 'Project'}
                  </button>
                ))}
              </div>

              {/* Close */}
              <button type="button" onClick={requestClose} aria-label="Close"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors flex-shrink-0 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Journey strip */}
            <div className="relative flex items-center px-6 py-3.5 gap-0 overflow-x-auto scrollbar-none min-h-[52px]" style={{ borderBottom: '1px solid var(--border-default)' }}>
              {/* Progress line along the bottom */}
              <span className="absolute left-0 bottom-0 h-0.5 rounded-r-sm transition-[width] duration-700 [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)]"
                style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg,var(--accent-primary),#818cf8)' }} />
              {steps.map((s, i) => (
                <React.Fragment key={i}>
                  <JourneyStep label={s.label} num={i + 1} status={s.status} />
                  {i < steps.length - 1 && <JourneyLine filled={s.status === 'done'} />}
                </React.Fragment>
              ))}
              <span className="text-[11.5px] font-semibold uppercase tracking-widest text-[var(--text-muted)] opacity-70 mx-2.5 shrink-0 hidden sm:inline self-center leading-none">then</span>
              {laterSteps.map((s, i) => (
                <React.Fragment key={i}>
                  <JourneyStep label={s.label} num={steps.length + i + 1} status={done && i === 0 ? 'active' : 'later'} isLater={!done || i > 0} />
                  {i < laterSteps.length - 1 && <span className="hidden sm:inline"><JourneyLine dashed /></span>}
                </React.Fragment>
              ))}
            </div>
          </header>

          {/* ── Body ────────────────────────────────────────────────────── */}
          <div className="flex-1 min-h-0 overflow-auto grid gap-5 p-5 sm:p-6"
            style={{ gridTemplateColumns: done ? '1fr' : 'minmax(0,1.12fr) minmax(0,0.88fr)' }}>

            {/* Success screen */}
            {done && createdTarget && (
              <SuccessScreen target={createdTarget} mode={mode} gName={gName} reduced={reduced} onClose={onClose} />
            )}

            {/* Left column - form */}
            {!done && (
              <div className="flex flex-col gap-3 min-w-0">

                {/* Error banner */}
                {(error || recoveryAction) && (
                  <div className="flex items-start gap-2.5 p-3 rounded-2xl border text-[13px]"
                    style={{ background: 'var(--sev-high-muted,#fdeded)', borderColor: 'var(--sev-high-border,#f3c6c6)', color: '#7f1d1d', animation: 'atm-tip 0.3s ease' }}>
                    <Warning size={16} className="mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold block">{mode === 'asset' ? "The target wasn't added." : "The project wasn't created."}</span>
                      <span className="block text-[12.5px] opacity-85 mt-0.5">{error || 'This action is blocked by your current plan limit.'}</span>
                    </div>
                    {!isPlatformAdmin && recoveryAction && (
                      <Link href={recoveryAction.href}
                        className="shrink-0 px-3 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-bold no-underline">
                        {recoveryAction.label}
                      </Link>
                    )}
                    <button type="button" onClick={() => { setError(''); setRecoveryAction(null); handleSubmit(); }}
                      className="shrink-0 px-3 py-1 rounded-lg border border-current text-xs font-semibold cursor-pointer hover:bg-white/40">
                      Try again
                    </button>
                  </div>
                )}

                {/* ── Address input ── */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-[22px] h-[22px] rounded-[7px] bg-[var(--text-primary)] text-white flex items-center justify-center text-[12px] font-bold flex-shrink-0">1</span>
                    <span className="text-[14px] font-bold tracking-tight">
                      {mode === 'asset' ? "What do you want to protect?" : "Main domain of the company"}
                    </span>
                    <span className="text-[12.5px] text-[var(--text-muted)] ml-auto hidden sm:inline">
                      {mode === 'asset' ? 'Paste a website, IP, range or link' : 'Paste or type a domain'}
                    </span>
                  </div>

                  <AddressField
                    value={mode === 'asset' ? aHost : gHost}
                    onChange={v => { mode === 'asset' ? setAHost(v) : setGHost(v); setFieldErrors({}); }}
                    det={displayDet}
                    fieldError={fieldErrors.host}
                    pending={!!pendingDet}
                    inputRef={addrInputRef}
                    mode={mode}
                    onFix={v => { mode === 'asset' ? setAHost(v) : setGHost(v); addrInputRef.current?.focus(); }}
                    reduced={reduced}
                  />
                </div>

                {/* ── Organize section ── */}
                <OrgSection
                  mode={mode}
                  addrOk={addrOk}
                  groups={groups}
                  aGroupId={aGroupId}
                  setAGroupId={setAGroupId}
                  suggestedGroupId={suggestedGroupId}
                  aLabel={aLabel}
                  setALabel={setALabel}
                  aTags={aTags}
                  tagInput={tagInput}
                  setTagInput={setTagInput}
                  handleTagKeyDown={handleTagKeyDown}
                  addTag={addTag}
                  removeTag={removeTag}
                  tagInputRef={tagInputRef}
                  gName={gName}
                  setGName={setGName}
                  det={displayDet}
                />
              </div>
            )}

            {/* Right column - preview */}
            {!done && (
              <PreviewCard
                artType={artType}
                artVal={artVal}
                checks={previewChecks}
                badge={previewBadge}
                isReady={isReady}
                mode={mode}
                selectedGroup={selectedGroup}
                aLabel={aLabel}
                aTags={aTags}
                reduced={reduced}
              />
            )}
          </div>

          {/* ── Footer ──────────────────────────────────────────────────── */}
          <footer className="flex-shrink-0 flex items-center gap-4 px-6 py-3 border-t border-[var(--border-default)]"
            style={{ background: '#fcfcfe' }}>

            {confirm ? (
              /* Discard confirmation */
              <div className="flex items-center gap-3 w-full" style={{ animation: 'atm-tip 0.25s ease' }}>
                <span className="text-[var(--text-primary)] font-medium flex-1">Discard what you entered?</span>
                <button type="button" onClick={() => setConfirm(false)}
                  className="h-11 px-4 rounded-xl border border-[var(--border-default)] bg-white text-[var(--text-secondary)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-elevated)]">
                  Keep editing
                </button>
                <button type="button" onClick={onClose}
                  className="h-11 px-4 rounded-xl text-sm font-semibold text-white cursor-pointer"
                  style={{ background: '#c42b2b' }}>
                  Discard
                </button>
              </div>
            ) : done ? (
              /* Done footer */
              <div className="flex items-center justify-between w-full">
                <button
                  type="button"
                  onClick={() => setDone(false)}
                  className="h-11 px-4 rounded-xl border border-[var(--border-default)] bg-white text-[var(--text-secondary)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-elevated)] inline-flex items-center gap-2"
                >
                  <ArrowLeft size={15} />
                  Back
                </button>
                <div className="flex gap-3">
                  <button type="button" onClick={() => { const m = mode; switchMode(m); setDone(false); setCreatedTarget(null); setAHost(''); setGHost(''); setATags([]); setALabel(''); setGName(''); setAGroupId(preselectedGroup?.id ?? ''); setTagInput(''); setError(''); setFieldErrors({}); }}
                    className="h-11 px-4 rounded-xl border border-[var(--border-default)] bg-white text-[var(--text-secondary)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-elevated)] inline-flex items-center gap-2">
                    <Plus size={15} />{mode === 'asset' ? 'Add another target' : 'Create another project'}
                  </button>
                  <button type="button" onClick={onClose}
                    className="h-11 px-5 rounded-xl text-sm font-bold text-white cursor-pointer"
                    style={{ background: 'var(--accent-primary)' }}>
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* Normal footer */
              <>
                <p className="text-[13px] text-[var(--text-muted)] flex-1 leading-snug">
                  Only add assets you own or are allowed to test.
                </p>
                <div className="flex gap-2.5 ml-auto flex-shrink-0">
                  <button type="button" onClick={requestClose} disabled={saving}
                    className="h-11 px-4 rounded-xl border border-[var(--border-default)] bg-white text-[var(--text-secondary)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-elevated)] disabled:opacity-50">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saving || (mode === 'asset' ? !aHost.trim() : !gHost.trim())}
                    className="h-11 px-5 rounded-xl text-sm font-bold text-white min-w-[150px] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'var(--accent-primary)' }}
                    aria-busy={saving}
                  >
                    {saving ? (
                      <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white" style={{ animation: 'atm-spin 0.7s linear infinite' }} />{mode === 'group' ? 'Creating…' : 'Adding…'}</>
                    ) : (
                      <>{mode === 'group' ? <FolderIcon size={15} /> : <Plus size={15} strokeWidth={3} />}{mode === 'group' ? 'Create project' : 'Add target'}</>
                    )}
                  </button>
                </div>
              </>
            )}
          </footer>
        </div>
      </div>
    </>
  );
}

// ─── Address field ────────────────────────────────────────────────────────────

function AddressField({
  value, onChange, det, fieldError, pending, inputRef, mode, onFix, reduced,
}: {
  value: string; onChange: (v: string) => void; det: DetectResult;
  fieldError?: string; pending: boolean; inputRef: React.RefObject<HTMLInputElement | null>;
  mode: Mode; onFix: (v: string) => void; reduced: boolean;
}) {
  const known = det.state === 'ok';
  const hasErr = det.state === 'error' || !!fieldError;
  const TypeIcon = known && det.type ? TYPE_META[det.type].Icon : SearchIcon;
  const badge = known && det.type ? TYPE_META[det.type].badge : null;
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) { onChange(text.trim()); inputRef.current?.focus(); }
    } catch { inputRef.current?.focus(); }
  };
  void reduced;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex items-center gap-3 h-16 px-3 rounded-[18px] border-2 transition-[border-color,box-shadow] duration-200 ${
          hasErr ? 'border-[var(--sev-high-border,#e8a0a0)] focus-within:border-[var(--sev-high-border,#c42b2b)] focus-within:shadow-[0_0_0_5px_rgba(196,43,43,.1)]'
          : known ? 'border-[#8fd3a9] focus-within:border-[var(--ok,#15803d)] focus-within:shadow-[0_0_0_5px_rgba(21,128,61,.08)]'
          : 'border-[var(--border-default)] focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_5px_var(--accent-muted,rgba(79,70,229,.1))]'
        }`}
        style={{ background: 'white' }}
      >
        {/* Type icon */}
        <span className={`w-11 h-11 rounded-[14px] flex items-center justify-center flex-shrink-0 transition-[background,color] duration-300 ${known ? 'bg-[var(--accent-subtle,#eef0ff)] text-[var(--accent-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
          <TypeIcon size={21} />
        </span>

        {/* Input */}
        <div className="flex-1 min-w-0 relative h-full flex items-center">
          <input
            ref={inputRef}
            id={mode === 'asset' ? 'atm-addr' : 'atm-ghost'}
            type="text"
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={e => onChange(e.target.value)}
            aria-label={mode === 'asset' ? 'Asset address' : 'Main domain'}
            aria-describedby="atm-detect"
            aria-invalid={hasErr ? 'true' : 'false'}
            className="w-full h-full border-0 outline-none bg-transparent text-[18px] text-[var(--text-primary)] placeholder:text-transparent"
            style={{ fontFamily: 'var(--font-mono,JetBrains Mono,monospace)' }}
          />
          {!value && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[18px] text-[var(--text-muted)] pointer-events-none select-none whitespace-nowrap overflow-hidden max-w-full"
              style={{ fontFamily: 'var(--font-mono,JetBrains Mono,monospace)' }}>
              {mode === 'group' ? 'acme.com' : 'acme.com or 203.0.113.10'}
            </span>
          )}
        </div>

        {/* Type badge */}
        {badge && (
          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] text-[13px] font-semibold flex-shrink-0 border"
            style={{ background: 'var(--ok-tint,#e8f6ee)', borderColor: 'var(--ok-line,#bfe6cd)', color: '#14532d', animation: 'atm-pop 0.3s cubic-bezier(0.3,1.4,0.5,1)' }}>
            <TypeIcon size={16} />{badge}
          </span>
        )}

        {/* Paste button */}
        {!value && (
          <button type="button" onClick={handlePaste}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[11px] border border-[var(--border-default)] bg-white text-[var(--text-secondary)] text-[13px] font-semibold flex-shrink-0 cursor-pointer hover:bg-[var(--accent-subtle,#eef0ff)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors">
            <Clipboard size={15} />Paste
          </button>
        )}

        {/* Clear button */}
        {value && (
          <button type="button" onClick={() => onChange('')} aria-label="Clear address"
            className="w-9 h-9 rounded-[11px] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] flex-shrink-0 cursor-pointer transition-colors">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Detection / error message */}
      <div id="atm-detect" aria-live="polite" className="min-h-[36px]">
        <DetectMsg det={pending ? { state: 'pending' } : det} fieldError={fieldError} onFix={onFix} mode={mode} />
      </div>
    </div>
  );
}

// ─── Detection message ────────────────────────────────────────────────────────

function DetectMsg({ det, fieldError, onFix, mode }: { det: DetectResult; fieldError?: string; onFix: (v: string) => void; mode: Mode }) {
  if (fieldError) {
    return (
      <div className="flex items-start gap-2 text-[13.5px] rounded-xl px-1 py-1.5" style={{ color: '#7f1d1d', animation: 'atm-tip 0.3s ease' }}>
        <Warning size={16} className="flex-shrink-0 mt-0.5 text-[#c42b2b]" /><span>{fieldError}</span>
      </div>
    );
  }
  if (det.state === 'empty') return (
    <div className="flex items-start gap-2 text-[13.5px] text-[var(--text-muted)] px-1 py-1.5">
      <Info size={16} className="flex-shrink-0 mt-0.5" />
      <span>{mode === 'group' ? "Enter the company's main web address, like acme.com." : 'Paste a domain, subdomain, IP, IP range or web link.'}</span>
    </div>
  );
  if (det.state === 'pending') return (
    <div className="flex items-center gap-2 text-[13.5px] text-[var(--text-muted)] px-1 py-1.5">
      <span className="w-4 h-4 rounded-full border-2 border-[var(--border-default)] border-t-[var(--text-muted)] flex-shrink-0"
        style={{ animation: 'atm-spin 0.7s linear infinite' }} />
      <span>Checking…</span>
    </div>
  );
  if (det.state === 'error') {
    return (
      <div className="flex items-start gap-2 text-[13.5px] rounded-xl px-3 py-2.5 border"
        style={{ background: 'var(--sev-critical-muted,#fdeded)', borderColor: 'var(--sev-high-border,#f3c6c6)', color: '#7f1d1d', animation: 'atm-tip 0.3s ease' }}>
        <Warning size={16} className="flex-shrink-0 mt-0.5 text-[#c42b2b]" />
        <span className="flex-1 font-semibold">{det.msg}
          {det.fix && (
            <button type="button" onClick={() => onFix(det.fix!.value)}
              className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-current text-[12.5px] font-semibold cursor-pointer hover:bg-white/40">
              {det.fix.label}
            </button>
          )}
        </span>
      </div>
    );
  }
  if (det.state === 'ok') {
    const TypeIcon = det.type ? TYPE_META[det.type].Icon : SearchIcon;
    return (
      <div className="flex flex-col gap-1 px-1" style={{ animation: 'atm-tip 0.3s ease' }}>
        <div className="flex items-center gap-2 text-[13.5px] text-[var(--text-secondary)] py-1">
          <Check size={16} className="flex-shrink-0 text-[var(--ok,#15803d)]" />
          <span>It will be added as a</span>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[7px] border border-[var(--ok-line,#bfe6cd)] text-[12.5px] font-semibold"
            style={{ background: 'white', color: '#14532d' }}>
            <TypeIcon size={14} />{det.type ? TYPE_META[det.type].label : ''}
          </span>
        </div>
        {det.warn && (
          <div className="flex items-start gap-2 text-[13px] rounded-xl px-3 py-2 border"
            style={{ background: 'var(--warn-tint,#fff6e5)', borderColor: 'var(--warn-line,#f6d9a3)', color: '#7c3f06' }}>
            <Warning size={15} className="flex-shrink-0 mt-0.5" /><span>{det.warn}</span>
          </div>
        )}
        {det.hint && (
          <div className="flex items-center gap-2 text-[13px] text-[var(--text-muted)] py-1">
            <Info size={14} className="flex-shrink-0" />
            <span>{det.hint.msg}</span>
            <button type="button" onClick={() => onFix(det.hint!.value)}
              className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[var(--border-default)] bg-white text-[12.5px] font-semibold text-[var(--accent-primary)] cursor-pointer hover:bg-[var(--accent-subtle,#eef0ff)] hover:border-[var(--accent-primary)]">
              {det.hint.label}
            </button>
          </div>
        )}
      </div>
    );
  }
  return null;
}

// ─── Organize section ─────────────────────────────────────────────────────────

function OrgSection({
  mode, addrOk, groups, aGroupId, setAGroupId, suggestedGroupId,
  aLabel, setALabel, aTags, tagInput, setTagInput, handleTagKeyDown, addTag, removeTag, tagInputRef,
  gName, setGName, det,
}: {
  mode: Mode; addrOk: boolean; groups: ApiTarget[]; aGroupId: string; setAGroupId: (v: string) => void;
  suggestedGroupId: string | null; aLabel: string; setALabel: (v: string) => void;
  aTags: string[]; tagInput: string; setTagInput: (v: string) => void;
  handleTagKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  addTag: (t: string) => boolean; removeTag: (t: string) => void;
  tagInputRef: React.RefObject<HTMLInputElement | null>;
  gName: string; setGName: (v: string) => void; det: DetectResult;
}) {
  const suggestedName = useMemo(() => {
    const root = mode === 'group' ? det.value : '';
    if (!root) return '';
    return root.split('.')[0].split('-').filter(Boolean).map((w: string) => w[0].toUpperCase() + w.slice(1)).join(' ');
  }, [mode, det.value]);

  return (
    <div className={`rounded-[18px] p-4 transition-[opacity,filter] duration-300 ${!addrOk ? 'opacity-50 pointer-events-none' : ''}`}
      style={{ background: 'var(--bg-elevated)' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-[22px] h-[22px] rounded-[7px] flex items-center justify-center text-[12px] font-bold flex-shrink-0 text-white ${!addrOk ? 'bg-[var(--text-muted)]' : 'bg-[var(--text-primary)]'}`}>2</span>
        <span className="text-[14px] font-bold tracking-tight">{mode === 'group' ? 'Name it' : 'Organize it'}</span>
        <span className="text-[12.5px] text-[var(--text-muted)]">(optional)</span>
        {!addrOk && <span className="ml-auto text-[12.5px] text-[var(--text-muted)] inline-flex items-center gap-1"><Info size={13} />Enter an address first</span>}
      </div>

      {mode === 'group' ? (
        /* Group: just name */
        <div>
          <label htmlFor="atm-gname" className="text-[12.5px] font-semibold text-[var(--text-secondary)] block mb-1.5">Project name</label>
          <div className="flex items-center h-11 px-3 rounded-xl border border-[var(--border-default)] bg-white focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_4px_var(--accent-muted,rgba(79,70,229,.1))] transition-all">
            <input id="atm-gname" type="text" maxLength={60} value={gName} onChange={e => setGName(e.target.value)}
              placeholder={suggestedName || 'e.g. Acme Production'}
              className="w-full h-full border-0 outline-none bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
          </div>
          <p className="text-[12.5px] text-[var(--text-muted)] mt-1.5 pl-0.5">
            {suggestedName ? `Shown on the dashboard and in reports. Leave empty to use "${suggestedName}".` : 'Shown on the dashboard and in reports.'}
          </p>
        </div>
      ) : (
        /* Asset: project cards + name + tags */
        <div className="flex flex-col gap-3">
          {/* Project cards */}
          <div>
            <span className="text-[12.5px] font-semibold text-[var(--text-secondary)] block mb-2">Project</span>
            <div
              role="radiogroup"
              aria-label="Project"
              className="grid gap-2 max-h-[152px] overflow-auto pb-0.5 pr-0.5"
              style={{ gridTemplateColumns: 'repeat(2, minmax(0,1fr))' }}
            >
              {/* Standalone card */}
              <GroupCard id="" name="Standalone" sub="Not in a project" icon={<TargetIcon size={17} />}
                selected={aGroupId === ''} suggested={false} onSelect={() => setAGroupId('')} />
              {/* Real groups */}
              {[...groups]
                .sort((a, b) => (b.id === suggestedGroupId ? 1 : 0) - (a.id === suggestedGroupId ? 1 : 0))
                .map(g => (
                  <GroupCard key={g.id} id={g.id}
                    name={g.name || g.host}
                    sub={g.stats?.child_count != null ? `${g.stats.child_count} asset${g.stats.child_count !== 1 ? 's' : ''}` : g.host}
                    icon={<FolderIcon size={17} />}
                    selected={aGroupId === g.id}
                    suggested={g.id === suggestedGroupId}
                    onSelect={() => setAGroupId(g.id)}
                  />
                ))}
            </div>
          </div>

          {/* Name + tags row */}
          <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {/* Display name */}
            <div>
              <label htmlFor="atm-dname" className="text-[12.5px] font-semibold text-[var(--text-secondary)] flex items-center gap-1 mb-1.5">
                <FileText size={12} />Display name <span className="font-normal text-[var(--text-muted)]">(optional)</span>
              </label>
              <div className="flex items-center h-11 px-3 rounded-xl border border-[var(--border-default)] bg-white focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_4px_var(--accent-muted,rgba(79,70,229,.1))] transition-all">
                <input id="atm-dname" type="text" maxLength={80} value={aLabel} onChange={e => setALabel(e.target.value)}
                  placeholder={addrOk && det.value ? (det.value.length > 30 ? det.value.slice(0, 29) + '…' : det.value) : ''}
                  className="w-full h-full border-0 outline-none bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
              </div>
            </div>

            {/* Labels / tags */}
            <div>
              <label htmlFor="atm-tagin" className="text-[12.5px] font-semibold text-[var(--text-secondary)] flex items-center gap-1 mb-1.5">
                <TagIcon size={12} />Labels <span className="font-normal text-[var(--text-muted)]">(optional)</span>
              </label>
              <div className="flex flex-wrap items-center gap-1.5 min-h-[44px] px-2 py-1.5 rounded-xl border border-[var(--border-default)] bg-white focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_4px_var(--accent-muted,rgba(79,70,229,.1))] transition-all">
                {aTags.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 h-6 pl-2.5 pr-1 rounded-lg bg-[var(--accent-subtle,#eef0ff)] text-[var(--accent-primary)] text-[12.5px] font-medium"
                    style={{ animation: 'atm-chip 0.3s cubic-bezier(0.3,1.4,0.5,1)' }}>
                    {t}
                    <button type="button" onClick={() => removeTag(t)} aria-label={`Remove label ${t}`}
                      className="w-5 h-5 rounded-md flex items-center justify-center hover:bg-[rgba(79,70,229,.12)] cursor-pointer">
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <input
                  ref={tagInputRef}
                  id="atm-tagin"
                  type="text"
                  maxLength={100}
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={() => { if (tagInput.trim() && addTag(tagInput)) setTagInput(''); }}
                  placeholder={aTags.length ? '' : 'Add a label'}
                  aria-label="Add label"
                  className="flex-1 min-w-[80px] border-0 outline-none bg-transparent text-[14px] text-[var(--text-primary)] h-7 placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Group card ───────────────────────────────────────────────────────────────

function GroupCard({ id, name, sub, icon, selected, suggested, onSelect }: {
  id: string; name: string; sub: string; icon: React.ReactNode;
  selected: boolean; suggested: boolean; onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`grid items-center min-h-[54px] px-3 py-2 rounded-xl border-[1.5px] text-left transition-[border-color,background] duration-200 cursor-pointer gap-2.5 ${
        selected ? 'bg-[var(--accent-subtle,#eef0ff)] border-[var(--accent-primary)]' : 'bg-white border-[var(--border-default)] hover:border-[var(--accent-primary)]/40'
      }`}
      style={{ gridTemplateColumns: '32px 1fr auto' }}
    >
      <span className={`w-8 h-8 rounded-[9px] flex items-center justify-center flex-shrink-0 transition-[background,color] duration-200 ${selected ? 'bg-[var(--accent-primary)] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
        {icon}
      </span>
      <span className="min-w-0">
        <b className="block text-[13.5px] font-semibold leading-tight truncate text-[var(--text-primary)]">{name}</b>
        <small className="block text-[12px] leading-snug text-[var(--text-muted)]">{sub}</small>
      </span>
      <span className="flex items-center justify-end min-w-[18px]">
        {suggested && !selected && <em className="not-italic text-[11.5px] font-semibold text-[var(--ok,#15803d)]">Suggested</em>}
        {selected && <Check size={16} strokeWidth={3} className="text-[var(--accent-primary)]" />}
      </span>
    </button>
  );
}

// ─── Preview card ─────────────────────────────────────────────────────────────

function PreviewCard({
  artType, artVal, checks, badge, isReady, mode, selectedGroup, aLabel, aTags, reduced,
}: {
  artType: AssetType | 'group' | 'empty'; artVal: string; checks: string[];
  badge: string | null; isReady: boolean; mode: Mode;
  selectedGroup?: ApiTarget; aLabel: string; aTags: string[]; reduced: boolean;
}) {
  return (
    <div className="sticky top-0 flex flex-col rounded-[20px] border border-[var(--border-default)] p-4 min-w-0"
      style={{ background: 'linear-gradient(180deg,#fafaff 0%,#fff 70%)' }}>
      <div className="flex items-start justify-between gap-2 text-[13.5px] font-semibold">
        <span>{mode === 'group' ? 'What goes in this project' : 'What Pentoolkit will check'}</span>
        <span className={`text-[12.5px] font-medium px-2 py-0.5 rounded-[7px] flex-shrink-0 ${
          isReady ? 'bg-[var(--ok-tint,#e8f6ee)] text-[#14532d]' : badge ? 'bg-[var(--accent-subtle,#eef0ff)] text-[var(--accent-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
        }`}>
          {isReady ? (mode === 'group' ? 'Ready to create' : 'Ready to add') : (badge ?? 'Waiting')}
        </span>
      </div>

      {/* SVG diagram */}
      <div className="flex-1 min-h-[140px] flex items-center justify-center my-2">
        <ArtSvg type={artType} val={artVal} reduced={reduced} />
      </div>

      {/* Checklist */}
      <ul className={`list-none flex flex-col gap-2 pb-3 border-b border-[var(--border-default)] ${artType === 'empty' ? 'opacity-40' : ''}`}>
        {checks.map((c, i) => (
          <li key={c} className="grid text-[13px] text-[var(--text-secondary)]"
            style={{ gridTemplateColumns: '20px 1fr', gap: 8, animation: artType !== 'empty' ? `atm-tip 0.35s ease both ${reduced ? '' : `${i * 70 + 200}ms`}` : undefined }}>
            <Check size={16} className="text-[var(--accent-primary)] mt-0.5" /><span>{c}</span>
          </li>
        ))}
      </ul>

      {/* Summary rows */}
      {mode === 'asset' && artType !== 'empty' && (
        <div className="flex flex-col gap-1.5 pt-3 text-[13px]">
          <SumRow k="Project" v={selectedGroup ? (selectedGroup.name || selectedGroup.host) : 'Standalone'} dim={!selectedGroup} />
          <SumRow k="Name" v={aLabel.trim() ? (aLabel.trim().length > 30 ? aLabel.trim().slice(0, 29) + '…' : aLabel.trim()) : 'Same as address'} dim={!aLabel.trim()} />
          <SumRow k="Labels" v={aTags.length ? aTags.join(', ') : 'None'} dim={!aTags.length} />
        </div>
      )}
      {mode === 'group' && artType !== 'empty' && (
        <div className="flex flex-col gap-1.5 pt-3 text-[13px]">
          <SumRow k="Main domain" v={artVal || '-'} dim={!artVal} />
        </div>
      )}
    </div>
  );
}

function SumRow({ k, v, dim }: { k: string; v: string; dim: boolean }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: '84px 1fr', gap: 10 }}>
      <span className="text-[var(--text-muted)]">{k}</span>
      <b className={`font-semibold truncate ${dim ? 'text-[var(--text-muted)] font-normal' : 'text-[var(--text-primary)]'}`}>{v}</b>
    </div>
  );
}

// ─── Success screen ───────────────────────────────────────────────────────────

function SuccessScreen({
  target,
  mode,
  gName,
  reduced,
  onClose,
}: {
  target: ApiTarget;
  mode: Mode;
  gName: string;
  reduced: boolean;
  onClose: () => void;
}) {
  const isGroup = mode === 'group';
  const displayName = isGroup ? (gName.trim() || target.name || target.host) : target.host;
  const toast = useToast();
  const [scanLoading, setScanLoading] = useState(false);
  const [scanStarted, setScanStarted] = useState(false);

  const handleSurfaceScan = async () => {
    if (scanLoading || scanStarted) return;
    setScanLoading(true);
    try {
      await ptkClient.post(`/api/v2/targets/${target.id}/scan`, { preset: 'quick' });
      setScanStarted(true);
      toast.success(`Surface scan started for ${target.host}`);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to trigger surface scan.');
      toast.error(msg);
    } finally {
      setScanLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto py-4">
      {/* Success heading */}
      <div className="grid gap-4 items-center" style={{ gridTemplateColumns: '64px 1fr' }}>
        {/* Animated phone payment success checkmark */}
        <div className="relative w-16 h-16 flex-shrink-0 flex items-center justify-center">
          {/* Expanding ripple ring 1 */}
          <span
            className="absolute inset-0 rounded-full border-2 border-[#16a34a]/30 pointer-events-none"
            style={{
              animation: reduced ? undefined : 'pay-ripple 1.6s cubic-bezier(0.1, 0.8, 0.3, 1) 0.15s forwards',
            }}
          />
          {/* Expanding ripple ring 2 */}
          <span
            className="absolute inset-0 rounded-full border border-[#22c55e]/25 pointer-events-none"
            style={{
              animation: reduced ? undefined : 'pay-ripple 1.6s cubic-bezier(0.1, 0.8, 0.3, 1) 0.35s forwards',
            }}
          />

          {/* Micro burst sparkles */}
          {!reduced && [
            { tx: '22px', ty: '-20px', bg: '#16a34a', size: 5, delay: '0.4s' },
            { tx: '-22px', ty: '-16px', bg: '#6366f1', size: 4, delay: '0.45s' },
            { tx: '24px', ty: '14px', bg: '#22c55e', size: 4, delay: '0.42s' },
            { tx: '-20px', ty: '18px', bg: '#818cf8', size: 5, delay: '0.48s' },
            { tx: '0px', ty: '-26px', bg: '#22c55e', size: 4, delay: '0.38s' },
            { tx: '2px', ty: '26px', bg: '#16a34a', size: 4, delay: '0.44s' },
          ].map((s, idx) => (
            <span
              key={idx}
              className="absolute rounded-full pointer-events-none"
              style={{
                width: s.size,
                height: s.size,
                backgroundColor: s.bg,
                ['--tx' as string]: s.tx,
                ['--ty' as string]: s.ty,
                animation: `pay-spark 0.75s cubic-bezier(0.16, 1, 0.3, 1) ${s.delay} forwards`,
              } as React.CSSProperties}
            />
          ))}

          {/* Core circular badge with spring pop & glow */}
          <div
            className="relative w-16 h-16 rounded-full flex items-center justify-center bg-white"
            style={{
              animation: reduced
                ? undefined
                : 'pay-pop 0.65s cubic-bezier(0.175, 0.885, 0.32, 1.275) both, pay-glow 0.8s ease-out 0.4s both',
              boxShadow: '0 4px 16px -2px rgba(22, 163, 74, 0.2)',
            }}
          >
            <svg viewBox="0 0 88 88" width={64} height={64} aria-hidden className="w-full h-full">
              {/* Background soft tint */}
              <circle cx={44} cy={44} r={39} fill="rgba(22, 163, 74, 0.05)" />
              {/* Outer guide track */}
              <circle
                cx={44}
                cy={44}
                r={39}
                fill="none"
                stroke="var(--ok-line, #bfe6cd)"
                strokeWidth={4}
                opacity={0.4}
              />
              {/* Drawing circle stroke */}
              <circle
                cx={44}
                cy={44}
                r={39}
                fill="none"
                stroke="var(--ok, #15803d)"
                strokeWidth={4.5}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={reduced ? 0 : 100}
                style={{
                  transform: 'rotate(-90deg)',
                  transformOrigin: 'center',
                  animation: reduced
                    ? undefined
                    : 'pay-circle-draw 0.55s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards',
                }}
              />
              {/* Drawing tickmark stroke */}
              <path
                d="M27 45 L39 57 L63 31"
                fill="none"
                stroke="var(--ok, #15803d)"
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={reduced ? 0 : 100}
                style={{
                  animation: reduced
                    ? undefined
                    : 'pay-check-draw 0.42s cubic-bezier(0.34, 1.4, 0.64, 1) 0.38s forwards',
                }}
              />
            </svg>
          </div>
        </div>
        <div>
          <h3 className="text-[20px] font-black tracking-tight leading-tight text-[var(--text-primary)] m-0">
            {isGroup
              ? `Project "${displayName.length > 34 ? displayName.slice(0, 33) + '…' : displayName}" is ready`
              : <><code className="font-mono font-bold">{target.host.length > 34 ? target.host.slice(0, 33) + '…' : target.host}</code> is in your inventory</>}
          </h3>
          <p className="text-[var(--text-muted)] m-0 mt-1 text-[13.5px]">
            {isGroup ? 'Next, add the assets that belong to it.' : "Your target has been added successfully. Choose what you'd like to do next."}
          </p>
        </div>
      </div>

      {/* Next-step cards */}
      <div className="flex flex-col gap-3">
        {/* 1. Run a Surface Scan (Primary) */}
        <button
          type="button"
          onClick={handleSurfaceScan}
          disabled={scanLoading || scanStarted}
          className="relative flex items-center gap-4 p-4 rounded-2xl border-[1.5px] border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-left cursor-pointer transition-all hover:shadow-xs group w-full disabled:cursor-default"
          style={{ animation: reduced ? undefined : 'atm-tip 0.4s ease both 700ms' }}
        >
          <span className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--accent-primary)] text-white shrink-0 shadow-xs">
            <RocketLaunch size={20} className="text-white" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[14.5px] font-bold text-[var(--text-primary)]">Run a Surface Scan</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#6366f1]/15 text-[var(--accent-primary)]">Get started</span>
            </div>
            <p className="text-[12.5px] text-[var(--text-secondary)] m-0 mt-0.5 leading-snug">
              Discover exposed ports, services and potential security weaknesses.
              <br className="hidden sm:inline" /> No ownership verification needed.
            </p>
          </div>
          {scanLoading ? (
            <span className="w-5 h-5 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin shrink-0 ml-2" />
          ) : scanStarted ? (
            <span className="text-xs font-bold text-[#15803d] inline-flex items-center gap-1 shrink-0 ml-2 bg-[#dcfce7] px-2.5 py-1 rounded-full border border-[#86efac]">
              <Check size={13} strokeWidth={2.5} /> Started
            </span>
          ) : (
            <ArrowRight size={18} className="text-[var(--accent-primary)] shrink-0 transition-transform group-hover:translate-x-0.5 ml-2" />
          )}
        </button>

        {/* 2. Verify Ownership (Optional) */}
        <Link
          href={`/dashboard/targets/${target.id}?tab=access`}
          onClick={onClose}
          className="relative flex items-center gap-4 p-4 rounded-2xl border border-[var(--border-default)] bg-white hover:border-[var(--accent-primary)]/40 hover:bg-[#fbfbff] text-left cursor-pointer transition-all hover:shadow-xs group w-full no-underline"
          style={{ animation: reduced ? undefined : 'atm-tip 0.4s ease both 780ms' }}
        >
          <span className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
            <Shield size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[14.5px] font-bold text-[var(--text-primary)]">Verify Ownership</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#eef2f6] text-[#475569] border border-[#cbd5e1]/40">Optional</span>
            </div>
            <p className="text-[12.5px] text-[var(--text-secondary)] m-0 mt-0.5 leading-snug">
              Verify your domain to unlock AI Pentest and advanced security testing that requires ownership verification.
            </p>
          </div>
          <ArrowRight size={18} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-transform group-hover:translate-x-0.5 ml-2" />
        </Link>

        {/* 3. Open Target */}
        <Link
          href={`/dashboard/targets/${target.id}`}
          onClick={onClose}
          className="relative flex items-center gap-4 p-4 rounded-2xl border border-[var(--border-default)] bg-white hover:border-[var(--accent-primary)]/40 hover:bg-[#fbfbff] text-left cursor-pointer transition-all hover:shadow-xs group w-full no-underline"
          style={{ animation: reduced ? undefined : 'atm-tip 0.4s ease both 860ms' }}
        >
          <span className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
            <ArrowSquareOut size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <span className="text-[14.5px] font-bold text-[var(--text-primary)] block">Open Target</span>
            <p className="text-[12.5px] text-[var(--text-secondary)] m-0 mt-0.5 leading-snug">
              View your target overview, scan history, findings and settings.
            </p>
          </div>
          <ArrowRight size={18} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-transform group-hover:translate-x-0.5 ml-2" />
        </Link>

        {/* Note banner */}
        <div
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[12.5px] text-[var(--text-secondary)] mt-1"
          style={{ animation: reduced ? undefined : 'atm-tip 0.4s ease both 940ms' }}
        >
          <Info size={16} className="text-[var(--accent-primary)] shrink-0" />
          <span>
            <strong className="font-semibold text-[var(--text-primary)]">Note:</strong> Ownership verification is only required for AI Pentest and scans that need verified access.
          </span>
        </div>
      </div>
    </div>
  );
}
