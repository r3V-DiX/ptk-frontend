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

export interface AttackSurface {
    ports:        OpenPort[];
    technologies: Technology[];
    subdomains:   Subdomain[];
}

/** Mirrors HIGH_RISK_PORTS in ptk-backend app/services/target_service.py. */
export const HIGH_RISK_PORTS = new Set([21, 22, 23, 25, 445, 1433, 3306, 3389, 5432, 5900, 6379, 9200, 27017]);

interface IntelPortLike { port: number; protocol: string; service: string; ip: string; severity: string; first_seen: string; high_risk?: boolean }
interface IntelTechLike { name: string; version: string; source: string; first_seen: string }
interface IntelSubLike  { host: string; first_seen: string }
export interface IntelligenceLike {
    open_ports: IntelPortLike[];
    tech_stack: IntelTechLike[];
    subdomains: IntelSubLike[];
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
        subdomains:   intel.subdomains.map(s => ({ host: s.host, first_seen: s.first_seen })),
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
    meta_info?:  { tech?: unknown; subdomains?: unknown } | null;
}

/** Derive the attack surface from raw findings (used for group targets). */
export function deriveSurfaceFromFindings(findings: SurfaceFinding[]): AttackSurface {
    const portMap = new Map<number, OpenPort>();
    const techMap = new Map<string, Technology>();
    const subdomainMap = new Map<string, Subdomain>();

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
    }

    return {
        ports:        sortPorts(Array.from(portMap.values()), p => HIGH_RISK_PORTS.has(p.port)),
        technologies: Array.from(techMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        subdomains:   Array.from(subdomainMap.values()),
    };
}
