import { getDomain } from 'tldts';

/**
 * Record name to type when the DNS provider appends the zone automatically:
 * the full name minus ".<registrable domain>" (eTLD+1, via the Public Suffix List).
 * Returns null when no registrable domain can be determined (IPs, localhost, unknown suffixes).
 */
export function relativeRecordName(fullName: string): string | null {
  const registrable = getDomain(fullName);
  if (!registrable || !fullName.endsWith(`.${registrable}`)) return null;
  return fullName.slice(0, -(registrable.length + 1));
}
