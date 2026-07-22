// src/app/dashboard/scheduled-scans/[id]/edit/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import ScheduledScanForm from '@/components/scheduled-scans/ScheduledScanForm';

export default function EditScheduledScanPage() {
  const { id } = useParams<{ id: string }>();
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ptkClient
      .get(`/api/v1/scheduled-scans/${id}`)
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load scheduled scan'))
      .finally(() => setLoading(false));
  }, [id]);

  if (!isAdmin && !hasFeature('scheduled_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Scheduled Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full gap-2"
      style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
      <span className="w-3 h-3 rounded-full animate-spin" style={{
        borderWidth: 1.5, borderStyle: 'solid',
        borderTopColor: 'transparent',
        borderRightColor:'var(--accent-primary)',
        borderBottomColor:'var(--accent-primary)',
        borderLeftColor:'var(--accent-primary)',
      }} />
      <span className="text-xs">Loading...</span>
    </div>
  );

  if (error || !data) return (
    <div className="flex items-center justify-center h-full">
      <p className="text-xs" style={{ color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>
        {error ?? 'Scan not found'}
      </p>
    </div>
  );

  return (
    <div className="flex flex-col" style={{ height: '100%' }}>
      <ScheduledScanForm existing={data} />
    </div>
  );
}