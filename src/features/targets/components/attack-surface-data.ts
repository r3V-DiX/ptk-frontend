// src/features/targets/components/attack-surface-data.ts
// Data shaping for the Attack Surface tab (pure TS, unit-tested).
//
// Standalone targets read the backend /intelligence profile (single source of truth,
// shared with Overview and Intelligence). Groups keep deriving from findings because
// GET /targets/{group}/findings aggregates child-target scans while /intelligence only
// covers the group's own scans.

export interface OpenPort {
    port:       number;
    protocol:   string;
    service:    string;
    product:    string;
    version:    string;
    ip:         string;
    severity:   string;
    first_seen: string;
}

export interface Technology {
    name:       string;
    version:    string;
    source:     string;
    first_seen: string;
}

export interface Subdomain {
    host:       string;
    first_seen: string;
}

export interface DiscoveredEndpoint {
    endpoint:      string;
    method:        string;
    status_code:   number;
    is_exposed:    boolean;
    source_script: string;
    first_seen:    string;
}

export interface AttackSurface {
    ports:        OpenPort[];
    technologies: Technology[];
    subdomains:   Subdomain[];
    endpoints:    DiscoveredEndpoint[];
}

/** Mirrors HIGH_RISK_PORTS in ptk-backend app/services/target_service.py. */
export const HIGH_RISK_PORTS = new Set([21, 22, 23, 25, 445, 1433, 3306, 3389, 5432, 5900, 6379, 9200, 27017]);

interface IntelPortLike { port: number; protocol: string; service: string; ip: string; severity: string; first_seen: string; high_risk?: boolean }
interface IntelTechLike { name: string; version: string; source: string; first_seen: string }
interface IntelSubLike  { host: string; first_seen: string }
interface IntelEndpointLike { endpoint: string; method?: string; status_code?: number; is_exposed?: boolean; source_script?: string; first_seen?: string }

export interface IntelligenceLike {
    open_ports:  IntelPortLike[];
    tech_stack:  IntelTechLike[];
    subdomains:  IntelSubLike[];
    endpoints?:  IntelEndpointLike[];
}


// ── Subdomain hostnames ───────────────────────────────────────────────────────
// Some scanners store a descriptive sentence instead of a bare hostname (e.g. "DNS brute-force
// enumeration identified www.example.com resolving to IP 1.2.3.4. ..."). Show and scan the real
// hostnames inside it. Single tokens (already a hostname) are kept as-is.

const HOSTNAME_RE = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\b/gi;

export function extractHostnames(raw: string): string[] {
    const text = (raw ?? '').trim();
    if (!text) return [];
    if (!/\s/.test(text)) return [text];
    const found = text.match(HOSTNAME_RE) ?? [];
    const unique = Array.from(new Set(found.map(h => h.toLowerCase())));
    return unique.length ? unique : [text];
}

/** Expand/dedupe subdomain records into one record per real hostname (first occurrence wins). */
export function normalizeSubdomains<T extends { host: string; first_seen: string }>(list: T[]): { host: string; first_seen: string }[] {
    const seen = new Map<string, { host: string; first_seen: string }>();
    for (const s of list) {
        for (const host of extractHostnames(s.host)) {
            if (!seen.has(host)) seen.set(host, { host, first_seen: s.first_seen });
        }
    }
    return Array.from(seen.values());
}

/** Which of `candidates` appear in the recent scans' tool list (case-insensitive). */
export function ranTools(toolsUsed: string[] | undefined, candidates: string[]): string[] {
    const used = new Set((toolsUsed ?? []).map(t => String(t).toLowerCase()));
    return candidates.filter(c => used.has(c));
}

function sortPorts(ports: OpenPort[], isHighRisk: (p: OpenPort) => boolean): OpenPort[] {
    return [...ports].sort((a, b) => {
        const aRisk = isHighRisk(a) ? 0 : 1;
        const bRisk = isHighRisk(b) ? 0 : 1;
        return aRisk - bRisk || a.port - b.port;
    });
}

/** Map the backend intelligence profile onto the tab's view model. */
export function surfaceFromIntelligence(intel: IntelligenceLike): AttackSurface {
    const highRisk = new Set(intel.open_ports.filter(p => p.high_risk).map(p => p.port));
    const ports = sortPorts(
        intel.open_ports.map(p => ({
            port: p.port, protocol: p.protocol, service: p.service,
            product: '', version: '',
            ip: p.ip, severity: p.severity, first_seen: p.first_seen,
        })),
        p => highRisk.has(p.port),
    );
    return {
        ports,
        technologies: [...intel.tech_stack].sort((a, b) => a.name.localeCompare(b.name)),
        subdomains:   normalizeSubdomains(intel.subdomains),
        endpoints:    (intel.endpoints ?? []).map(ep => ({
            endpoint:      ep.endpoint,
            method:        ep.method ?? 'GET',
            status_code:   ep.status_code ?? 0,
            is_exposed:    Boolean(ep.is_exposed),
            source_script: ep.source_script ?? '',
            first_seen:    ep.first_seen ?? '',
        })).sort((a, b) => a.endpoint.localeCompare(b.endpoint)),
    };
}

/** The subset of a finding the derivation reads. */
export interface SurfaceFinding {
    tool?:       string | null;
    title?:      string | null;
    evidence?:   unknown;
    severity?:   string | null;
    first_seen?: string | null;
    created_at?: string | null;
    meta_info?:  {
        tech?:       unknown;
        subdomains?: unknown;
        section?:    unknown;
        probes?:     unknown;
        endpoints?:  unknown;
        [key: string]: unknown;
    } | null;
}

/** Derive the attack surface from raw findings (used for group targets). */
export function deriveSurfaceFromFindings(findings: SurfaceFinding[]): AttackSurface {
    const portMap = new Map<number, OpenPort>();
    const techMap = new Map<string, Technology>();
    const subdomainMap = new Map<string, Subdomain>();
    const endpointMap = new Map<string, DiscoveredEndpoint>();

    for (const f of findings) {
        const tool  = (f.tool  ?? '').toLowerCase();
        const title = (f.title ?? '');
        const firstSeen = f.first_seen ?? f.created_at ?? '';

        if (tool === 'nmap' && title.startsWith('Open Port')) {
            const titleMatch = title.match(/Open Port (\d+)\/(\w+)/i);
            if (titleMatch) {
                const portNum  = Number(titleMatch[1]);
                const protocol = titleMatch[2] ?? 'tcp';

                if (!isNaN(portNum) && portNum > 0 && !portMap.has(portNum)) {
                    const ev       = String(f.evidence ?? '');
                    const ipMatch  = ev.match(/^([\d.]+):/);
                    const svcMatch = ev.match(/- (\S+)\s*$/);

                    portMap.set(portNum, {
                        port:       portNum,
                        protocol,
                        service:    svcMatch ? svcMatch[1] : '—',
                        product:    '',
                        version:    '',
                        ip:         ipMatch ? ipMatch[1] : '',
                        severity:   f.severity ?? 'info',
                        first_seen: firstSeen,
                    });
                }
            }
        }

        if ((tool === 'httpx' || tool === 'whatweb') && f.meta_info?.tech) {
            const techArr: { name: string; version: string }[] =
                Array.isArray(f.meta_info.tech) ? (f.meta_info.tech as { name: string; version: string }[]) : [];
            for (const t of techArr) {
                if (!t.name) continue;
                const key = `${t.name.toLowerCase()}@${(t.version ?? '').toLowerCase()}`;
                if (!techMap.has(key)) {
                    techMap.set(key, { name: t.name, version: t.version ?? '', source: tool, first_seen: firstSeen });
                }
            }
        }

        if ((tool === 'subfinder' || tool === 'dns') && title.toLowerCase().includes('subdomain')) {
            const metaSubdomains: string[] =
                Array.isArray(f.meta_info?.subdomains) ? (f.meta_info.subdomains as string[]) : [];

            if (metaSubdomains.length > 0) {
                for (const host of metaSubdomains) {
                    if (host && !subdomainMap.has(host)) subdomainMap.set(host, { host, first_seen: firstSeen });
                }
            } else if (f.evidence) {
                const lines = String(f.evidence)
                    .split('\n')
                    .map((l: string) => l.trim())
                    .filter((l: string) => l.length > 0 && l.includes('.'));
                for (const host of lines) {
                    if (!subdomainMap.has(host)) subdomainMap.set(host, { host, first_seen: firstSeen });
                }
            }
        }

        if (tool === 'js_hunter') {
            const meta = f.meta_info;
            if (meta) {
                if (meta.section === 'probes' && Array.isArray(meta.probes)) {
                    for (const p of meta.probes as Array<{ url?: string; endpoint?: string; status_code?: number; is_exposed?: boolean; source_script?: string }>) {
                        const ep = (p.endpoint || p.url || '').trim();
                        if (!ep) continue;
                        const key = ep.toLowerCase();
                        if (!endpointMap.has(key)) {
                            endpointMap.set(key, {
                                endpoint:      ep,
                                method:        'GET',
                                status_code:   p.status_code ?? 0,
                                is_exposed:    Boolean(p.is_exposed || (p.status_code && p.status_code >= 200 && p.status_code < 300)),
                                source_script: p.source_script ?? '',
                                first_seen:    firstSeen,
                            });
                        }
                    }
                }
                if (Array.isArray(meta.endpoints)) {
                    for (const item of meta.endpoints as Array<string | { endpoint?: string; source_script?: string }>) {
                        const ep = typeof item === 'string' ? item.trim() : (item.endpoint || '').trim();
                        if (!ep) continue;
                        const key = ep.toLowerCase();
                        if (!endpointMap.has(key)) {
                            endpointMap.set(key, {
                                endpoint:      ep,
                                method:        'GET',
                                status_code:   0,
                                is_exposed:    false,
                                source_script: typeof item === 'object' && item.source_script ? item.source_script : '',
                                first_seen:    firstSeen,
                            });
                        }
                    }
                }
            }
        }
    }

    return {
        ports:        sortPorts(Array.from(portMap.values()), p => HIGH_RISK_PORTS.has(p.port)),
        technologies: Array.from(techMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        subdomains:   normalizeSubdomains(Array.from(subdomainMap.values())),
        endpoints:    Array.from(endpointMap.values()).sort((a, b) => a.endpoint.localeCompare(b.endpoint)),
    };
}
