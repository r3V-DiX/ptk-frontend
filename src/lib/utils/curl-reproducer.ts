/**
 * src/lib/utils/curl-reproducer.ts
 *
 * Generates ready-to-execute cURL reproduction commands from vulnerability findings,
 * HTTP evidence traces, and target parameters.
 */

import type { Finding } from '@/lib/types/index';

export interface CurlOptions {
  includeHeaders?: boolean;
  followRedirects?: boolean;
  insecureSsl?: boolean;
}

export function generateCurlCommand(
  finding: Partial<Finding> & { evidence?: string | null; target?: string | null; curl_poc?: string | null; meta_info?: Record<string, any> | null },
  options: CurlOptions = { includeHeaders: true, followRedirects: true, insecureSsl: true }
): string | null {
  // 0. Use authoritative pre-generated curl PoC from scanner engine if available
  const directPoc = finding.curl_poc || (finding as any).meta_info?.curl_poc;
  if (directPoc && typeof directPoc === 'string' && directPoc.trim()) {
    return directPoc.trim();
  }

  const target = finding.target || '';
  const evidence = finding.evidence || '';
  const title = (finding.title || '').toLowerCase();

  // 1. Resolve primary URL
  let url = '';
  
  // Try extracting full URL from evidence first
  const urlMatch = evidence.match(/https?:\/\/[^\s"'`<>]+/i);
  if (urlMatch) {
    url = urlMatch[0];
  } else if (target) {
    // If target is domain or IP, format into URL
    if (target.startsWith('http://') || target.startsWith('https://')) {
      url = target;
    } else {
      url = `https://${target}`;
    }
  }

  if (!url) {
    return null;
  }

  // 2. Resolve HTTP method
  let method = 'GET';
  if (/POST\s+/i.test(evidence)) {
    method = 'POST';
  } else if (/PUT\s+/i.test(evidence)) {
    method = 'PUT';
  } else if (/DELETE\s+/i.test(evidence)) {
    method = 'DELETE';
  } else if (/PATCH\s+/i.test(evidence)) {
    method = 'PATCH';
  }

  // 3. Extract custom headers or payloads based on vulnerability type
  const customHeaders: string[] = [
    '-H "User-Agent: Pentoolkit-Security-Audit/2.0"',
  ];

  if (title.includes('cors') || evidence.toLowerCase().includes('origin')) {
    customHeaders.push('-H "Origin: https://evil-attacker.com"');
  }

  if (title.includes('host header') || title.includes('host injection')) {
    customHeaders.push('-H "Host: evil.com"');
  }

  if (title.includes('x-forwarded') || title.includes('ip spoof')) {
    customHeaders.push('-H "X-Forwarded-For: 127.0.0.1"');
  }

  // 4. Assemble cURL command string
  const flags: string[] = ['curl', '-i', '-s'];

  if (options.insecureSsl) {
    flags.push('-k');
  }

  if (options.followRedirects) {
    flags.push('-L');
  }

  flags.push(`-X ${method}`);
  flags.push(`"${url}"`);

  if (options.includeHeaders) {
    flags.push(...customHeaders);
  }

  return flags.join(' \\\n  ');
}
