'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, SlidersHorizontal } from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { getTool, TOOLS } from '@/lib/config/tools';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import OptionReference from '@/components/tools/OptionReference';
import ToolLaunchForm from '@/components/tools/ToolLaunchForm';
import ToolRecentScans, { type RecentScan } from '@/components/tools/ToolRecentScans';
import ToolDetailHeader from '@/components/tools/ToolDetailHeader';

export default function ToolDetailPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const { isPlatformAdmin, isLoading: authLoading } = useAuth();
  const toolId = params.id as string;
  const tool = getTool(toolId);

  useEffect(() => {
    if (authLoading) return;
    if (!isPlatformAdmin) {
      toast.info('Individual tool execution is restricted to platform administrators. Please use scan profiles.');
      router.replace('/dashboard/scans');
    }
  }, [isPlatformAdmin, authLoading, router, toast]);

  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [totalScans, setTotalScans] = useState(0);

  const fetchRecentScans = useCallback(async () => {
    try {
      const res = await ptkClient.get('/api/v2/scans', { params: { limit: 10, offset: 0 } });
      const raw = res.data?.data ?? res.data;
      const all: any[] = Array.isArray(raw) ? raw : raw?.items ?? raw?.scans ?? [];
      const filtered = all.filter((s: any) => (s.tools ?? s.tools_used ?? []).includes(toolId));
      setRecentScans(filtered);
      setTotalScans(filtered.length);
    } catch {
      setRecentScans([]);
    } finally {
      setScansLoading(false);
    }
  }, [toolId]);

  useEffect(() => {
    fetchRecentScans();
  }, [fetchRecentScans]);

  const handleLaunched = (scanId: string) => {
    router.push(`/dashboard/scans/${scanId}`);
  };

  if (!isPlatformAdmin) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Redirecting to Scans...</span>
      </div>
    );
  }

  if (!tool) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 20,
        padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%',
      }}>
        <Link
          href="/dashboard/tools"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: 'var(--font-sans)', fontSize: 13,
            color: 'var(--text-muted)', textDecoration: 'none',
            transition: 'color var(--transition-fast)',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
        >
          <ArrowLeft size={14} />
          Back to Tools
        </Link>
        <div style={{
          padding: 20, borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
        }}>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 500,
            color: 'var(--danger)', margin: '0 0 12px 0',
          }}>
            Tool <span style={{ fontFamily: 'var(--font-mono)' }}>{toolId}</span> not found
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: '0 0 12px 0',
          }}>
            Available tools:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {TOOLS.map(t => (
              <Link
                key={t.id}
                href={`/dashboard/tools/${t.id}`}
                style={{
                  fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                  padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-secondary)', textDecoration: 'none',
                }}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 20,
      padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%',
    }}>
      <ToolDetailHeader tool={tool} totalScans={totalScans} />

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 20, alignItems: 'start',
      }}>
        {/* Left column: Run scan + options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <ToolLaunchForm tool={tool} onLaunched={handleLaunched} />

          {/* Option reference */}
          <div style={{
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
            overflow: 'hidden',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)',
            }}>
              <SlidersHorizontal size={14} color="var(--text-muted)" />
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                color: 'var(--text-primary)', margin: 0,
              }}>
                Option Reference
              </p>
            </div>
            <OptionReference tool={tool} />
          </div>
        </div>

        {/* Right column: Recent scans */}
        <ToolRecentScans
          recentScans={recentScans}
          scansLoading={scansLoading}
          totalScans={totalScans}
          toolId={tool.id}
        />
      </div>
    </div>
  );
}
