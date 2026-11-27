'use client';
// Path: src/features/pqc/components/PqcCreateProjectModal.tsx

import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { useCreatePqcProject } from '../hooks';
import type { DataSensitivity, ExposureLevel, PolicyPackId } from '../types';
import { extractApiError } from '@/lib/utils/api-error';

interface PqcCreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (projectId: string) => void;
}

export function PqcCreateProjectModal({ open, onClose, onCreated }: PqcCreateProjectModalProps) {
  const createMutation = useCreatePqcProject();
  const [name, setName] = useState('');
  const [policyPackId, setPolicyPackId] = useState<PolicyPackId>('nist_ir_8547');
  const [dataSensitivity, setDataSensitivity] = useState<DataSensitivity>('confidential');
  const [exposureLevel, setExposureLevel] = useState<ExposureLevel>('internet_facing');
  const [secrecyLifetimeYears, setSecrecyLifetimeYears] = useState(10);
  const [migrationTimeYears, setMigrationTimeYears] = useState(3);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    try {
      const created = await createMutation.mutateAsync({
        name: name.trim(),
        policy_pack_id: policyPackId,
        data_sensitivity: dataSensitivity,
        exposure_level: exposureLevel,
        secrecy_lifetime_years: secrecyLifetimeYears,
        migration_time_years: migrationTimeYears,
      });
      setName('');
      onClose();
      onCreated?.(created.id);
    } catch (err) {
      setError(extractApiError(err, 'Failed to create PQC project.'));
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">New PQC Readiness Project</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Project Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Core Banking TLS & API Gateway"
              className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Compliance Policy Pack
              </label>
              <select
                value={policyPackId}
                onChange={(e) => setPolicyPackId(e.target.value as PolicyPackId)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              >
                <option value="nist_ir_8547">NIST IR 8547</option>
                <option value="cnsa_2_0">NSA CNSA 2.0</option>
                <option value="india_dst_2026">India DST 2026</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Data Sensitivity
              </label>
              <select
                value={dataSensitivity}
                onChange={(e) => setDataSensitivity(e.target.value as DataSensitivity)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              >
                <option value="confidential">Confidential</option>
                <option value="restricted">Restricted</option>
                <option value="internal">Internal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Exposure Level
              </label>
              <select
                value={exposureLevel}
                onChange={(e) => setExposureLevel(e.target.value as ExposureLevel)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              >
                <option value="internet_facing">Internet Facing</option>
                <option value="device">Device / Embedded</option>
                <option value="internal">Internal Network</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Secrecy (yrs)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={secrecyLifetimeYears}
                  onChange={(e) => setSecrecyLifetimeYears(Number(e.target.value) || 1)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Migration (yrs)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={migrationTimeYears}
                  onChange={(e) => setMigrationTimeYears(Number(e.target.value) || 1)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
