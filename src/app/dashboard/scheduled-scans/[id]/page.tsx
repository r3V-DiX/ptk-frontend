'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Play, Pencil, Clock, Target, Wrench, CalendarClock, Loader2, ArrowLeft,
} from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import ScheduledScanHistory from '@/components/scheduled-scans/ScheduledScanHistory';
import { describeLocal } from '@/components/scheduled-scans/CronPreview';

interface ScheduledScan {
  id: string;
  label: string | null;
  target: string;
  tools: string[];
  cron_expression: string;
  cron_description: string | null;
  is_active: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  run_count: number;
  created_at: string;
}

const LABEL_STYLE: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, fontSize: 11,
  fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em',
  color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)',
};
const VAL_STYLE: React.CSSProperties = {
  fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)',
};

function InfoCard({ scan, cronLabel }: { scan: ScheduledScan; cronLabel: string }) {
  return (
    <div style={{
      backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-md)', padding: '20px', marginBottom: 'var(--space-lg)',
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 20,
    }}>
      <div>
        <div style={LABEL_STYLE}><CalendarClock size={12} />Schedule</div>
        <p style={VAL_STYLE}>{cronLabel}</p>
      </div>
      <div>
        <div style={LABEL_STYLE}><Target size={12} />Target</div>
        <p style={{ ...VAL_STYLE, fontFamily: 'var(--font-mono)' }}>{scan.target}</p>
      </div>
      <div>
        <div style={LABEL_STYLE}><Wrench size={12} />Tools</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {scan.tools.map((t) => (
            <span key={t} style={{
              padding: '3px 8px', borderRadius: 'var(--radius-sm)', fontSize: 11,
              backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
              color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)',
            }}>{t}</span>
          ))}
        </div>
      </div>
      <div>
        <div style={LABEL_STYLE}><Clock size={12} />Stats</div>
        <p style={VAL_STYLE}>{scan.run_count} runs</p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>
          {scan.is_active ? 'Active' : 'Paused'}
        </p>
      </div>
    </div>
  );
}

export default function ScheduledScanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [scan, setScan] = useState<ScheduledScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useSetBreadcrumb(id, scan?.label ?? scan?.target);

  useEffect(() => {
    ptkClient
      .get(`/api/v1/scheduled-scans/${id}`)
      .then((r) => setScan(r.data))
      .catch(() => setError('Failed to load scheduled scan'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      if (toast.type === 'success') {
        setToast(null);
      } else {
        setToast(null);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function handleTrigger() {
    setTriggering(true);
    setToast(null);
    try {
      const res = await ptkClient.post(`/api/v1/scheduled-scans/${id}/trigger`);
      const scanId = res.data.scan_id ?? res.data?.scan_id;
      setToast({ type: 'success', message: 'Scan started' });
      setTimeout(() => {
        router.push(`/dashboard/scans/${scanId}`);
      }, 1500);
    } catch {
      setToast({ type: 'error', message: 'Failed to trigger scan' });
    } finally {
      setTriggering(false);
    }
  }

  if (!isAdmin && !hasFeature('scheduled_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Scheduled Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className="flex items-center justify-center h-full gap-2"
        style={{ color: 'var(--text-muted)' }}
      >
        <Loader2 size={16} style={{ animation: 'spin 0.7s linear infinite' }} />
        <span style={{ fontSize: 13, fontFamily: 'var(--font-sans)' }}>Loading...</span>
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ fontSize: 13, color: 'var(--danger)', fontFamily: 'var(--font-sans)' }}>
          {error ?? 'Scan not found'}
        </p>
      </div>
    );
  }

  const cronLabel = scan.cron_description || describeLocal(scan.cron_expression);

  return (
    <div style={{ padding: 'var(--space-lg)', maxWidth: 900, margin: '0 auto' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 'var(--z-toast)' as unknown as number,
            padding: '10px 16px',
            borderRadius: 'var(--radius-md)',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'var(--font-sans)',
            backgroundColor:
              toast.type === 'success' ? 'var(--status-success-bg)' : 'var(--status-error-bg)',
            color:
              toast.type === 'success' ? 'var(--status-success)' : 'var(--status-error)',
            border: `1px solid ${
              toast.type === 'success' ? 'var(--success-border)' : 'var(--danger-border)'
            }`,
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-lg)',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link
            href="/dashboard/scheduled-scans"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 12, color: 'var(--text-muted)', textDecoration: 'none',
              fontFamily: 'var(--font-sans)',
            }}
          >
            <ArrowLeft size={13} /> Scheduled Scans
          </Link>
          <h1
            style={{
              fontSize: 20,
              fontWeight: 600,
              color: 'var(--text-primary)',
              margin: 0,
              fontFamily: 'var(--font-sans)',
            }}
          >
            {scan.label || scan.target}
          </h1>
          {scan.label && (
            <p
              style={{
                fontSize: 13,
                color: 'var(--text-muted)',
                margin: '4px 0 0',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {scan.target}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {scan.is_active && (
            <button
              onClick={handleTrigger}
              disabled={triggering}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: 13,
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
                cursor: triggering ? 'not-allowed' : 'pointer',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                opacity: triggering ? 0.6 : 1,
                transition: 'all 0.15s',
              }}
            >
              {triggering ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} />
                  Running...
                </>
              ) : (
                <>
                  <Play size={14} />
                  Run Now
                </>
              )}
            </button>
          )}
          <Link
            href={`/dashboard/scheduled-scans/${id}/edit`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              fontSize: 13,
              fontWeight: 500,
              fontFamily: 'var(--font-sans)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              transition: 'all 0.15s',
            }}
          >
            <Pencil size={14} />
            Edit
          </Link>
        </div>
      </div>

      {/* Info card */}
      <InfoCard scan={scan} cronLabel={cronLabel} />

      {/* History */}
      <ScheduledScanHistory scheduledScanId={id} />

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
