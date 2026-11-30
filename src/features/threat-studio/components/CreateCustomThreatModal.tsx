'use client';

import React, { useState } from 'react';
import { X, ShieldAlert, AlertTriangle, Layers, Plus, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface CreateCustomThreatModalProps {
  isOpen: boolean;
  components: Array<{ id: string; name: string }>;
  defaultComponentId?: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: {
    component_id?: string;
    category: string;
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    cwe_id?: string;
    mitigation?: string;
  }) => Promise<void>;
}

const STRIDE_CATEGORIES = [
  { value: 'Spoofing', label: 'Spoofing (Identity)' },
  { value: 'Tampering', label: 'Tampering (Data Integrity)' },
  { value: 'Repudiation', label: 'Repudiation (Audit Trail)' },
  { value: 'Information Disclosure', label: 'Information Disclosure (Privacy)' },
  { value: 'Denial of Service', label: 'Denial of Service (Availability)' },
  { value: 'Elevation of Privilege', label: 'Elevation of Privilege (Access Control)' },
];

const SEVERITIES: Array<{ value: 'critical' | 'high' | 'medium' | 'low'; label: string }> = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export function CreateCustomThreatModal({
  isOpen,
  components,
  defaultComponentId,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateCustomThreatModalProps) {
  const [componentId, setComponentId] = useState<string>(defaultComponentId || '');
  const [category, setCategory] = useState<string>('Tampering');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [severity, setSeverity] = useState<'critical' | 'high' | 'medium' | 'low'>('medium');
  const [cweId, setCweId] = useState<string>('');
  const [mitigation, setMitigation] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    setError(null);
    try {
      await onSubmit({
        component_id: componentId || undefined,
        category,
        title: title.trim(),
        description: description.trim(),
        severity,
        cwe_id: cweId.trim() || undefined,
        mitigation: mitigation.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create custom threat');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`${TS_SURFACES.modal} w-full max-w-lg p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 text-[var(--accent-primary-text)]" />
            <h2 className={TS_TYPOGRAPHY.cardHeader}>Add Custom Threat</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">
          Define an architecture or business logic threat hypothesis specific to your application that deterministic heuristics might not capture.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-3 text-xs text-[var(--sev-critical-text)] flex items-center gap-2"
          >
            <AlertTriangle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Target Component (Optional)</label>
            <select
              value={componentId}
              onChange={(e) => setComponentId(e.target.value)}
              className={`${TS_SURFACES.select} w-full`}
            >
              <option value="">(Entire Architecture / Unscoped)</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>STRIDE Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${TS_SURFACES.select} w-full`}
              >
                {STRIDE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className={`${TS_SURFACES.select} w-full`}
              >
                {SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Threat Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Webhook signature bypass on checkout callback"
              className={`${TS_SURFACES.input} w-full`}
              required
            />
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>CWE ID (Optional)</label>
            <input
              type="text"
              value={cweId}
              onChange={(e) => setCweId(e.target.value)}
              placeholder="e.g. CWE-345 or CWE-287"
              className={`${TS_SURFACES.input} w-full font-mono text-xs`}
            />
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Description &amp; Attack Vector</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the preconditions, malicious actor objective, and exploit impact..."
              rows={3}
              className={`${TS_SURFACES.input} w-full text-xs`}
              required
            />
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Recommended Mitigation (Optional)</label>
            <textarea
              value={mitigation}
              onChange={(e) => setMitigation(e.target.value)}
              placeholder="e.g. Validate HMAC-SHA256 signature against webhook secret before dispatching event..."
              rows={2}
              className={`${TS_SURFACES.input} w-full text-xs`}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className={TS_BUTTONS.secondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={TS_BUTTONS.primary}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Saving Threat...
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  Add Custom Threat
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
