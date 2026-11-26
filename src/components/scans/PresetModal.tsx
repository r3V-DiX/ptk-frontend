'use client';
// src/components/scans/PresetModal.tsx
// State machine + API calls. All UI delegated to PresetModalLayout.

import React, { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { extractApiError, getBillingRecoveryAction, type RecoveryAction } from '@/lib/utils/api-error';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useAuth } from '@/contexts/auth-context';
import { PresetModalLayout } from './PresetModalLayout';

export interface PresetModalProps {
  targetHost:  string;
  targetId:    string;
  isGroup:     boolean;
  childHosts:  string[];
  childCount:  number;
  onClose:     () => void;
  onLaunched:  (presetId: string) => void;
}

export default function PresetModal({
  targetHost, targetId, isGroup, childHosts, childCount, onClose, onLaunched,
}: PresetModalProps) {
  const router = useRouter();
  const { isPlatformAdmin } = useAuth();
  const [selected,       setSelected]       = useState('quick');
  const [launching,      setLaunching]      = useState(false);
  const [error,          setError]          = useState('');
  const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);
  const [customTools,    setCustomTools]    = useState<string[]>([]);
  const [warnings,       setWarnings]       = useState<string[]>([]);
  const { tools: activeTools } = useActiveTools();

  const handleToggleTool = useCallback((tool: string) => {
    setCustomTools(prev => prev.includes(tool) ? prev.filter(t => t !== tool) : [...prev, tool]);
  }, []);

  const handleLaunch = useCallback(async () => {
    setLaunching(true);
    setError('');
    setRecoveryAction(null);
    try {
      const body: Record<string, unknown> = { preset: selected };
      if (selected === 'custom') body.tools = customTools;

      if (targetId) {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/scan`, body);
        const raw  = res.data?.data ?? res.data;
        const scanId = raw?.scan_id ?? raw?.id ?? res.data?.scan_id ?? res.data?.id;
        const bulkId = raw?.bulk_scan_id ?? res.data?.bulk_scan_id;
        const mode   = raw?.mode ?? res.data?.mode;
        if (raw?.warnings?.length) setWarnings(raw.warnings);
        else if (res.data?.warnings?.length) setWarnings(res.data.warnings);
        onLaunched(selected);
        if (mode === 'group' || (isGroup && (bulkId || scanId))) router.push(`/dashboard/scans/bulk/${bulkId ?? scanId}`);
        else if (scanId) router.push(`/dashboard/scans/${scanId}`);
        else router.push('/dashboard/scans');
      } else {
        const res  = await ptkClient.post('/api/v2/scans', { target: targetHost, preset: selected, ...(selected === 'custom' ? { tools: customTools } : {}) });
        const data = res.data?.data ?? res.data;
        const sid  = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
        onLaunched(selected);
        router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
      }
      onClose();
    } catch (e: unknown) {
      setError(extractApiError(e, 'Failed to launch scan'));
      setRecoveryAction(getBillingRecoveryAction(e));
    } finally {
      setLaunching(false);
    }
  }, [selected, customTools, targetId, targetHost, router, onClose, onLaunched, isGroup]);

  React.useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { setWarnings([]); onClose(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <PresetModalLayout
      targetHost={targetHost}
      targetId={targetId}
      isGroup={isGroup}
      childCount={childCount}
      selected={selected}
      onSelect={setSelected}
      onClose={onClose}
      launching={launching}
      onLaunch={handleLaunch}
      customTools={customTools}
      onToggleTool={handleToggleTool}
      activeToolIds={activeTools.map(t => t.id)}
      error={error}
      recoveryAction={recoveryAction}
      warnings={warnings}
      isPlatformAdmin={!!isPlatformAdmin}
    />,
    document.body
  );
}
