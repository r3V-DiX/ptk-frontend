// src/app/dashboard/findings/page.tsx
// Server component — fetches summary for accurate counts, passes to client

export const metadata = { title: 'Findings — Pentoolkit' };

import FindingsPage from '@/components/findings/FindingsPage';

export interface FindingsSummary {
  total:            number;
  by_severity:      Record<string, number>;
  by_status:        Record<string, number>;
  top_targets:      Array<{ target: string; count: number }>;
  needs_attention:  number;
}

async function fetchSummary(): Promise<FindingsSummary | null> {
  try {
    const apiUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const res = await fetch(`${apiUrl}/api/v1/findings/summary`, {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function FindingsPageRoute() {
  const summary = await fetchSummary();
  return <FindingsPage initialSummary={summary} />;
}