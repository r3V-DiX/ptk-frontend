'use client';
// src/app/dashboard/scans/bulk/[id]/page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { Finding, findingsAPI } from '@/features/findings/services/findings.service';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { BulkScanHeader } from './bulk-scan-header';
import { BulkScanTargets, ChildScan } from './bulk-scan-targets';
import { BulkScanFindings } from './bulk-scan-findings';

const sans: React.CSSProperties = { fontFamily: 'var(--font-sans)' };

interface BulkScanDetail {
  id?: string;
  bulk_scan_id?: string;
  status: string;
  tools: string[];
  total_targets: number;
  completed_targets: number;
  failed_targets: number;
  started_at: string;
  completed_at?: string;
  scans?: ChildScan[];
}

export default function BulkScanDetailPage() {
  const params = useParams();
  const bulkId = params.id as string;
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  useSetBreadcrumb(bulkId, 'Bulk Scan');

  if (!isAdmin && !hasFeature('bulk_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Bulk Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  const [bulk, setBulk]           = useState<BulkScanDetail | null>(null);
  const [loading, setLoading]     = useState(true);
  const [findings, setFindings]   = useState<Finding[]>([]);
  const [findLoading, setFindLoading] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [severityFilter, setSeverityFilter]   = useState('all');
  const [targetFilter, setTargetFilter]       = useState('all');
  const [actionError, setActionError]         = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [bulkFetchError, setBulkFetchError] = useState(false);
  const [findingsError, setFindingsError]   = useState(false);

  const fetchBulk = useCallback(async () => {
    setBulkFetchError(false);
    try {
      const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkId}`);
      setBulk(res.data);
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setBulk(null);
      } else {
        setBulkFetchError(true);
      }
    }
    finally { setLoading(false); }
  }, [bulkId]);

  const fetchFindings = useCallback(async () => {
    setFindLoading(true);
    setFindingsError(false);
    try {
      const res = await ptkClient.get(`/api/v2/bulk-scans/${bulkId}/findings`);
      const data = res.data;
      const list = Array.isArray(data) ? data
        : Array.isArray(data?.data) ? data.data
        : Array.isArray(data?.items) ? data.items
        : Array.isArray(data?.findings) ? data.findings
        : [];
      setFindings(list);
    } catch { setFindingsError(true); }
    finally { setFindLoading(false); }
  }, [bulkId]);

  useEffect(() => { fetchBulk(); fetchFindings(); }, [fetchBulk, fetchFindings]);

  useEffect(() => {
    if (!bulk) return;
    const isActive = bulk.status === 'running' || bulk.status === 'queued' ||
                     (bulk.scans ?? []).some(s => s.status === 'running' || s.status === 'queued');
    if (!isActive) return;
    const t = setInterval(() => { fetchBulk(); fetchFindings(); }, 4000);
    return () => clearInterval(t);
  }, [bulk, fetchBulk, fetchFindings]);

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      setFindings(prev => prev.map(f => f.id === updated.id ? updated : f));
      if (selectedFinding?.id === id) setSelectedFinding(prev => prev ? { ...prev, status } : null);
      return { success: true };
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? err?.message ?? 'Failed to update status';
      return { success: false, error: msg };
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await ptkClient.post(`/api/v1/bulk-scans/${bulkId}/cancel`);
      fetchBulk();
    } catch { setActionError('Failed to cancel bulk scan'); }
    finally { setIsCancelling(false); }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3" style={sans}>
        <div className="w-6 h-6 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading bulk scan...</span>
      </div>
    );
  }

  if (bulkFetchError) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3" style={sans}>
        <p className="font-bold mb-2" style={{ color: 'var(--sev-high-text)' }}>Failed to load bulk scan</p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Check your connection and try again.</p>
        <button onClick={fetchBulk} style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>Retry →</button>
        <Link href="/dashboard/scans" className="text-xs" style={{ color:'var(--text-muted)' }}>← Back to scans</Link>
      </div>
    );
  }

  if (!bulk) {
    return (
      <div className="flex flex-col items-center justify-center py-32" style={sans}>
        <p className="font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>Bulk scan not found</p>
        <Link href="/dashboard/scans" className="text-xs" style={{ color:'var(--accent-primary)' }}>← Back to scans</Link>
      </div>
    );
  }

  const childScans = bulk.scans ?? [];
  const isActive = bulk.status === 'running' || bulk.status === 'queued';
  const completedPct = bulk.total_targets > 0
    ? Math.round((bulk.completed_targets / bulk.total_targets) * 100) : 0;
  const targets = [...new Set(findings.map(f => (f as any).target ?? '').filter(Boolean))];
  const filteredFindings = findings.filter(f => {
    if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
    if (targetFilter !== 'all' && (f as any).target !== targetFilter) return false;
    return true;
  });

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5" style={sans}>
      {actionError && (
        <div className="px-4 py-2 text-xs rounded-sm" style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)' }}>
          {actionError}
        </div>
      )}

      <BulkScanHeader
        bulkId={bulkId} status={bulk.status}
        totalTargets={bulk.total_targets} completedTargets={bulk.completed_targets}
        failedTargets={bulk.failed_targets} runningCount={childScans.filter(s => s.status === 'running').length}
        findingsCount={findings.length} tools={bulk.tools}
        isActive={isActive} completedPct={completedPct}
        onCancelClick={() => setShowCancelConfirm(true)}
      />

      <BulkScanTargets childScans={childScans} />

      {findingsError && (
        <div style={{ margin: '0 24px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 16px', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)', borderRadius: 6 }}>
          <span style={{ fontSize: 12, color: 'var(--danger)' }}>Failed to load findings.</span>
          <button onClick={fetchFindings} style={{ fontSize: 11, fontWeight: 600, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}>Retry →</button>
        </div>
      )}
      <BulkScanFindings
        findings={findings} filteredFindings={filteredFindings}
        severityFilter={severityFilter} targetFilter={targetFilter} targets={targets}
        isActive={isActive} findLoading={findLoading}
        onSeverityFilter={setSeverityFilter} onTargetFilter={setTargetFilter}
        onClearFilters={() => { setSeverityFilter('all'); setTargetFilter('all'); }}
        onRefresh={fetchFindings} onSelectFinding={setSelectedFinding}
      />

      {selectedFinding && (
        <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
      )}

      <ConfirmDialog
        open={showCancelConfirm}
        title="Cancel bulk scan"
        message={`Stop scanning all ${bulk.total_targets} targets?`}
        detail="Completed child scans and their findings are preserved."
        confirmLabel={isCancelling ? 'Cancelling...' : 'Cancel All'}
        variant="warning"
        onConfirm={async () => {
          if (isCancelling) return;
          await handleCancel();
          setShowCancelConfirm(false);
        }}
        onCancel={() => { if (!isCancelling) setShowCancelConfirm(false); }}
      />
    </div>
  );
}
