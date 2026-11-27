'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { X, AlertTriangle, Shield, Upload, Layers, Target } from 'lucide-react';
import { useAllTargetsGraph } from '@/features/graph/useTargetsGraph';
import {
  useCreateFromTemplate,
  useGeneratePreview,
  useGenerateThreatModel,
  useImportPreview,
  useImportThreatModel,
} from '../api/useThreatModels';
import { parseApiError } from '../api/parseApiError';
import {
  ARCHETYPE_OPTIONS,
  type ArchetypeId,
  type GeneratePreviewResponse,
  type ImportFormat,
  type ImportPreviewResponse,
  type ParsedApiError,
} from '../types/threatStudio';
import { guessImportFormat, validateImportPayload } from '../utils/wizardHelpers';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

type WizardTab = 'target' | 'import' | 'template';

interface CreateThreatModelWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated: (result: { id: string; openAssumptionsCount?: number }) => void;
}

export function CreateThreatModelWizard({
  open,
  onClose,
  onCreated,
}: CreateThreatModelWizardProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const submitLockRef = useRef(false);

  const [tab, setTab] = useState<WizardTab>('target');
  const [name, setName] = useState('');
  const [targetId, setTargetId] = useState('');
  const [archetype, setArchetype] = useState<ArchetypeId | ''>('');
  const [templateArchetype, setTemplateArchetype] = useState<ArchetypeId>('three_tier_web');
  const [seedStarterTopology, setSeedStarterTopology] = useState(true);

  // Import state
  const [rawImportText, setRawImportText] = useState('');
  const [importFormat, setImportFormat] = useState<ImportFormat>('openapi');
  const [clientImportError, setClientImportError] = useState<string | null>(null);

  // Preview & error state
  const [genPreview, setGenPreview] = useState<GeneratePreviewResponse | null>(null);
  const [impPreview, setImpPreview] = useState<ImportPreviewResponse | null>(null);
  const [apiError, setApiError] = useState<ParsedApiError | null>(null);

  const { targets, loading: targetsLoading } = useAllTargetsGraph();
  const genPreviewMut = useGeneratePreview();
  const genMut = useGenerateThreatModel();
  const impPreviewMut = useImportPreview();
  const impMut = useImportThreatModel();
  const tplMut = useCreateFromTemplate();

  const isSubmitting =
    genMut.isPending || impMut.isPending || tplMut.isPending;
  const isPreviewing = genPreviewMut.isPending || impPreviewMut.isPending;

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const invalidatePreviews = () => {
    setGenPreview(null);
    setImpPreview(null);
    setApiError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawImportText(text);
    setImportFormat(guessImportFormat(text));
    const check = validateImportPayload(text);
    setClientImportError(check.valid ? null : check.error || 'Invalid file.');
    invalidatePreviews();
  };

  const handlePreviewTarget = async () => {
    setApiError(null);
    try {
      const res = await genPreviewMut.mutateAsync({
        name: name.trim(),
        target_id: targetId || undefined,
        archetype: archetype || undefined,
      });
      setGenPreview(res);
    } catch (err) {
      setGenPreview(null);
      setApiError(parseApiError(err));
    }
  };

  const handlePreviewImport = async () => {
    setApiError(null);
    const check = validateImportPayload(rawImportText);
    if (!check.valid) {
      setClientImportError(check.error || 'Invalid JSON.');
      return;
    }
    setClientImportError(null);
    try {
      const res = await impPreviewMut.mutateAsync({
        name: name.trim(),
        target_id: targetId || undefined,
        format: importFormat,
        payload: check.parsed,
      });
      setImpPreview(res);
    } catch (err) {
      setImpPreview(null);
      setApiError(parseApiError(err));
    }
  };

  const handleCreate = async () => {
    if (submitLockRef.current || isSubmitting || !name.trim()) return;
    submitLockRef.current = true;
    setApiError(null);
    try {
      if (tab === 'target') {
        if (!genPreview) return;
        const res = await genMut.mutateAsync({
          name: name.trim(),
          target_id: targetId || undefined,
          archetype: archetype || undefined,
        });
        onCreated({ id: res.id, openAssumptionsCount: res.open_assumptions_count });
      } else if (tab === 'import') {
        if (!impPreview) return;
        const check = validateImportPayload(rawImportText);
        if (!check.valid) return;
        const res = await impMut.mutateAsync({
          name: name.trim(),
          target_id: targetId || undefined,
          format: importFormat,
          payload: check.parsed,
        });
        onCreated({ id: res.id, openAssumptionsCount: res.open_assumptions_count });
      } else {
        const res = await tplMut.mutateAsync({
          name: name.trim(),
          target_id: targetId || undefined,
          archetype: templateArchetype,
          seed_starter_topology: seedStarterTopology,
        });
        onCreated({ id: res.id, openAssumptionsCount: res.open_assumptions_count });
      }
    } catch (err) {
      setApiError(parseApiError(err));
    } finally {
      submitLockRef.current = false;
    }
  };

  const canCreate =
    Boolean(name.trim()) &&
    !isSubmitting &&
    (tab === 'template' ||
      (tab === 'target' && Boolean(genPreview)) ||
      (tab === 'import' && Boolean(impPreview) && !clientImportError));

  const isNoScanError =
    apiError?.code === 'NO_DISCOVERY_DATA' || apiError?.code === 'NO_COMPLETED_SCAN';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-tm-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`${TS_SURFACES.card} w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 outline-none`}
      >
        <div className="flex items-center justify-between">
          <h2 id="create-tm-title" className={TS_TYPOGRAPHY.cardHeader}>
            New Threat Model
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Path Tabs */}
        <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-3" role="tablist">
          {(
            [
              { id: 'target', label: 'From PTK Target', icon: Target },
              { id: 'import', label: 'Import File', icon: Upload },
              { id: 'template', label: 'Template', icon: Layers },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                invalidatePreviews();
              }}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium ${
                tab === id
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Common Name */}
        <div className="space-y-1.5">
          <label htmlFor="tm-name-input" className="block text-sm font-medium">
            Threat Model Name <span className="text-red-400">*</span>
          </label>
          <input
            id="tm-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              invalidatePreviews();
            }}
            placeholder="e.g. Production Customer API"
            className={TS_SURFACES.input}
          />
        </div>

        {/* Common Optional Target */}
        <div className="space-y-1.5">
          <label htmlFor="tm-target-select" className="block text-sm font-medium">
            {tab === 'target' ? 'PTK Target' : 'Link PTK Target (Optional)'}
          </label>
          <select
            id="tm-target-select"
            value={targetId}
            onChange={(e) => {
              setTargetId(e.target.value);
              invalidatePreviews();
            }}
            className={TS_SURFACES.input}
            disabled={targetsLoading}
          >
            <option value="">
              {targetsLoading ? 'Loading targets...' : 'No target linked'}
            </option>
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name ? `${t.name} (${t.host})` : t.host}
              </option>
            ))}
          </select>
          {!targetId && (
            <p className="text-xs text-amber-400">
              Verification is disabled until a target is linked.
            </p>
          )}
        </div>

        {/* Path A: From PTK Target */}
        {tab === 'target' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="tm-archetype-select" className="block text-sm font-medium">
                Archetype Override (Optional)
              </label>
              <select
                id="tm-archetype-select"
                value={archetype}
                onChange={(e) => {
                  setArchetype(e.target.value as ArchetypeId | '');
                  invalidatePreviews();
                }}
                className={TS_SURFACES.input}
              >
                <option value="">Auto-detect from discovery</option>
                {ARCHETYPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handlePreviewTarget}
              disabled={!name.trim() || !targetId || isPreviewing}
              className={TS_BUTTONS.secondary}
            >
              {isPreviewing ? 'Loading Preview...' : 'Preview Discovery'}
            </button>

            {genPreview && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2 text-sm">
                <div className="font-medium">Discovery Preview</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>Routes: {genPreview.counts.routes}</div>
                  <div>Endpoints: {genPreview.counts.endpoints}</div>
                  <div>Ports: {genPreview.counts.ports}</div>
                  <div>Technologies: {genPreview.counts.technologies}</div>
                </div>
                {genPreview.detected_waf && (
                  <div className="text-xs">WAF: {genPreview.detected_waf}</div>
                )}
                {genPreview.scan_age_days != null && (
                  <div className="text-xs">
                    Scan age: {genPreview.scan_age_days} days
                    {genPreview.stale && (
                      <span className="ml-2 text-amber-400">
                        (Stale scan — consider running a fresh scan)
                      </span>
                    )}
                  </div>
                )}
                {genPreview.dropped_by_host_filter > 0 && (
                  <div className="text-xs text-[var(--text-muted)]">
                    Dropped by host filter: {genPreview.dropped_by_host_filter}
                  </div>
                )}
                {genPreview.truncated && (
                  <div className="text-xs text-amber-400">
                    Discovery output was truncated to safe limits.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Path B: Import File */}
        {tab === 'import' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="tm-import-file" className="block text-sm font-medium">
                Upload JSON File (max 10 MB)
              </label>
              <input
                id="tm-import-file"
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="block w-full text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tm-import-paste" className="block text-sm font-medium">
                Or Paste JSON Payload
              </label>
              <textarea
                id="tm-import-paste"
                rows={5}
                value={rawImportText}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawImportText(val);
                  setImportFormat(guessImportFormat(val));
                  const check = validateImportPayload(val);
                  setClientImportError(val.trim() && !check.valid ? check.error || null : null);
                  invalidatePreviews();
                }}
                placeholder='{"openapi": "3.0.0", "paths": {...}}'
                className={`${TS_SURFACES.input} font-mono text-xs`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tm-import-format" className="block text-sm font-medium">
                Format
              </label>
              <select
                id="tm-import-format"
                value={importFormat}
                onChange={(e) => {
                  setImportFormat(e.target.value as ImportFormat);
                  invalidatePreviews();
                }}
                className={TS_SURFACES.input}
              >
                <option value="openapi">OpenAPI 3.x</option>
                <option value="otm">Open Threat Model (OTM)</option>
                <option value="threat_dragon">OWASP Threat Dragon</option>
              </select>
            </div>

            {clientImportError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                {clientImportError}
              </div>
            )}

            <button
              type="button"
              onClick={handlePreviewImport}
              disabled={!name.trim() || !rawImportText.trim() || Boolean(clientImportError) || isPreviewing}
              className={TS_BUTTONS.secondary}
            >
              {isPreviewing ? 'Validating...' : 'Preview Import'}
            </button>

            {impPreview && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2 text-sm">
                <div className="font-medium">
                  Import Preview ({impPreview.detected_format})
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>Components: {impPreview.counts.components}</div>
                  <div>Flows: {impPreview.counts.flows}</div>
                  <div>Boundaries: {impPreview.counts.boundaries}</div>
                  <div>Endpoints: {impPreview.counts.endpoints}</div>
                </div>
                {impPreview.warnings.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="text-xs font-medium text-amber-400">
                      Warnings ({impPreview.warnings.length})
                    </div>
                    <ul className="list-disc pl-4 text-xs text-amber-300 space-y-0.5">
                      {impPreview.warnings.map((w, idx) => (
                        <li key={`${w.source_id}-${idx}`}>
                          {w.source_id}: {w.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Path C: Template */}
        {tab === 'template' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ARCHETYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTemplateArchetype(opt.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    templateArchetype === opt.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <Shield className="size-4 text-[var(--accent-primary)]" />
                    {opt.label}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {opt.description}
                  </p>
                </button>
              ))}
            </div>

            {/* Template Architecture Blueprint Preview */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-xs text-[var(--text-primary)]">
                  Template Architecture Blueprint
                </div>
                <span className="rounded-full bg-[var(--accent-subtle)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                  4 Components · 3 Flows · 3 Trust Zones
                </span>
              </div>

              <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {templateArchetype === 'three_tier_web' &&
                  'Includes Web Browser (External), Edge Reverse Proxy & WAF, Application Backend Service, and Relational PostgreSQL Database.'}
                {templateArchetype === 'cloud_native_microservices' &&
                  'Includes Web/Mobile Client (External), API Ingress Gateway, Core Order & Auth Microservice, and Managed Cache/DB.'}
                {templateArchetype === 'iot_embedded_device' &&
                  'Includes Remote Network Attacker, MQTT Telemetry Gateway, Device Firmware Controller, and Hardware Bus/Keystore.'}
                {templateArchetype === 'enterprise_corporate_ad' &&
                  'Includes Perimeter Threat Actor, Corporate VPN Gateway, Domain Member Workstation, and Primary Domain Controller (AD DS).'}
              </div>

              <div className="flex items-center gap-2 pt-1.5 border-t border-[var(--border-subtle)]">
                <input
                  id="tm-seed-starter"
                  type="checkbox"
                  checked={seedStarterTopology}
                  onChange={(e) => setSeedStarterTopology(e.target.checked)}
                  className="rounded border-[var(--border-default)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] cursor-pointer"
                />
                <label
                  htmlFor="tm-seed-starter"
                  className="text-xs text-[var(--text-primary)] font-medium cursor-pointer"
                >
                  Seed starter architecture topology &amp; initial STRIDE threats (recommended)
                </label>
              </div>
            </div>
          </div>
        )}

        {/* API Error Banner */}
        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400 space-y-1"
          >
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{apiError.code}</span>
            </div>
            <p className="text-xs">
              {isNoScanError && !apiError.message.toLowerCase().includes('run a scan')
                ? 'Run a scan on this target first. '
                : ''}
              {apiError.message}
            </p>
            {isNoScanError && (
              <Link
                href={targetId ? `/dashboard/targets/${targetId}` : '/dashboard/targets'}
                className="inline-block text-xs underline hover:text-red-300"
              >
                Go to target &amp; run a scan
              </Link>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
          <button type="button" onClick={onClose} className={TS_BUTTONS.secondary}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={!canCreate}
            className={TS_BUTTONS.primary}
          >
            {isSubmitting ? 'Creating...' : 'Create Threat Model'}
          </button>
        </div>
      </div>
    </div>
  );
}
