export interface DetectedEntities {
  scanIds: string[];
  bulkScanIds: string[];
  findingQuery?: string;
  target?: string;
  unmonitoredTarget?: string;
  monitoredTargets: string[];
  priorityFinding?: { target?: string; label?: string; severity?: string };
  isHighSeverity: boolean;
}

export function cleanEntityString(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[*`_#~]+/g, '').replace(/[.,:;!?]+$/, '').trim();
  return cleaned || undefined;
}

export function parseEntitiesFromText(text: string): DetectedEntities {
  const scanMatch = text.match(/\bscan_[0-9a-zA-Z_]+\b/g);
  const scanIds = scanMatch ? Array.from(new Set(scanMatch)) : [];

  const bulkMatch = text.match(/\bbulk_[0-9a-zA-Z_]+\b/g);
  const bulkScanIds = bulkMatch ? Array.from(new Set(bulkMatch)) : [];

  // Finding extraction
  let findingQuery: string | undefined;
  const typeMatch = text.match(/(?:Type|Finding):\s*([^\n\r]+)/i);
  if (typeMatch) {
    findingQuery = cleanEntityString(typeMatch[1]);
  }

  // Target extraction
  let target: string | undefined;
  const targetMatch = text.match(/Target:\s*([^\s\n\r]+)/i) ||
                      text.match(/TARGET (?:ADDED|REGISTERED):\s*`?([^\s\n\r`*]+)`?/i);
  if (targetMatch) {
    target = cleanEntityString(targetMatch[1]);
  }

  // Unmonitored scope detection (e.g. "Port scan on 192.168.1.50 -> outside monitored targets scope")
  let unmonitoredTarget: string | undefined;
  const unmonitoredMatch = text.match(/(?:Port scan on|scan on|target)\s+`?([0-9a-zA-Z.-]+)`?\s+->\s+outside monitored/i) ||
                           text.match(/Add\s+`?([0-9a-zA-Z.-]+)`?\s+to workspace/i) ||
                           text.match(/ADD TARGET:\s*`?([0-9a-zA-Z.-]+)`?/i);
  if (unmonitoredMatch) {
    unmonitoredTarget = cleanEntityString(unmonitoredMatch[1]);
  }

  // Monitored targets list extraction
  const monitoredTargets: string[] = [];
  const monitoredSection = text.match(/Monitored Targets:\s*([\s\S]*?)(?:Options:|Current Priority:|$)/i);
  if (monitoredSection) {
    const lines = monitoredSection[1].split('\n');
    for (const line of lines) {
      const clean = cleanEntityString(line.replace(/^[\s*-]+/, ''));
      if (clean && /^[0-9a-zA-Z.-]+$/.test(clean)) {
        monitoredTargets.push(clean);
      }
    }
  }

  // Priority finding extraction (e.g. "Current Priority: HIGH finding on domain.com (DMARC policy none)")
  let priorityFinding: DetectedEntities['priorityFinding'];
  const prioMatch = text.match(/Current Priority:\s*([A-Z]+)\s+finding\s+on\s+([0-9a-zA-Z.-]+)(?:\s*\(([^)]+)\))?/i);
  if (prioMatch) {
    priorityFinding = {
      severity: cleanEntityString(prioMatch[1]),
      target: cleanEntityString(prioMatch[2]),
      label: cleanEntityString(prioMatch[3]) || 'Vulnerability',
    };
  }

  const isHighSeverity = /high\s+severity|critical\s+severity|risk:\s*(?:high|critical)/i.test(text);

  return {
    scanIds,
    bulkScanIds,
    findingQuery,
    target,
    unmonitoredTarget,
    monitoredTargets,
    priorityFinding,
    isHighSeverity,
  };
}
