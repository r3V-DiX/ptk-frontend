// Path: src/app/admin/features/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Finding Severity Rules & Normalization Engine (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertTriangle,
  Tag,
  ShieldCheck,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  usePlatformSeverityRules,
  useCreatePlatformSeverityRule,
  useUpdatePlatformSeverityRule,
  useDeletePlatformSeverityRule,
  useApplySeverityRules,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformSeverityRule } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';

function SeverityBadge({ severity }: { severity: string }) {
  const sev = (severity || '').toLowerCase();
  if (sev === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <span className="size-1.5 rounded-full bg-rose-400" />
        CRITICAL
      </span>
    );
  }
  if (sev === 'high') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30">
        <span className="size-1.5 rounded-full bg-orange-400" />
        HIGH
      </span>
    );
  }
  if (sev === 'medium') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <span className="size-1.5 rounded-full bg-amber-400" />
        MEDIUM
      </span>
    );
  }
  if (sev === 'low') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
        <span className="size-1.5 rounded-full bg-blue-400" />
        LOW
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-gray-500/15 text-gray-400 border border-gray-500/30">
      <span className="size-1.5 rounded-full bg-gray-400" />
      INFO
    </span>
  );
}

export default function AdminSeverityRulesPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [applyScanId, setApplyScanId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PlatformSeverityRule | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [priority, setPriority] = useState(100);
  const [conditionField, setConditionField] = useState('title');
  const [conditionOperator, setConditionOperator] = useState('contains');
  const [conditionValue, setConditionValue] = useState('');
  const [newSeverity, setNewSeverity] = useState('critical');
  const [tagCweId, setTagCweId] = useState('');
  const [tagOwaspCategory, setTagOwaspCategory] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Confirm delete dialog state
  const [deleteRule, setDeleteRule] = useState<PlatformSeverityRule | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = usePlatformSeverityRules();

  const createMutation = useCreatePlatformSeverityRule();
  const updateMutation = useUpdatePlatformSeverityRule();
  const deleteMutation = useDeletePlatformSeverityRule();
  const applyMutation = useApplySeverityRules();

  const rules = data?.items || [];
  const activeRulesCount = rules.filter((r) => r.is_active).length;

  const openCreateModal = () => {
    setEditingRule(null);
    setName('');
    setPriority(100);
    setConditionField('title');
    setConditionOperator('contains');
    setConditionValue('');
    setNewSeverity('critical');
    setTagCweId('');
    setTagOwaspCategory('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rule: PlatformSeverityRule) => {
    setEditingRule(rule);
    setName(rule.name);
    setPriority(rule.priority);
    setConditionField(rule.condition_field);
    setConditionOperator(rule.condition_operator);
    setConditionValue(rule.condition_value);
    setNewSeverity(rule.new_severity);
    setTagCweId(rule.tag_cwe_id || '');
    setTagOwaspCategory(rule.tag_owasp_category || '');
    setIsActive(rule.is_active);
    setModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !conditionValue.trim()) {
      showError('Validation Error', 'Please fill in required fields: Name and Condition Value.');
      return;
    }

    if (editingRule) {
      updateMutation.mutate(
        {
          ruleId: editingRule.id,
          payload: {
            name: name.trim(),
            priority: Number(priority),
            condition_field: conditionField,
            condition_operator: conditionOperator,
            condition_value: conditionValue.trim(),
            new_severity: newSeverity,
            tag_cwe_id: tagCweId.trim() || undefined,
            tag_owasp_category: tagOwaspCategory.trim() || undefined,
            is_active: isActive,
          },
        },
        {
          onSuccess: () => {
            showSuccess('Rule Updated', `Severity rule "${name}" was updated successfully.`);
            setModalOpen(false);
          },
          onError: (err: any) => {
            showError('Update Failed', err?.response?.data?.message || err?.message || 'Failed to update rule');
          },
        }
      );
    } else {
      createMutation.mutate(
        {
          name: name.trim(),
          priority: Number(priority),
          condition_field: conditionField,
          condition_operator: conditionOperator,
          condition_value: conditionValue.trim(),
          new_severity: newSeverity,
          tag_cwe_id: tagCweId.trim() || undefined,
          tag_owasp_category: tagOwaspCategory.trim() || undefined,
          is_active: isActive,
        },
        {
          onSuccess: () => {
            showSuccess('Rule Created', `Severity rule "${name}" was created successfully.`);
            setModalOpen(false);
          },
          onError: (err: any) => {
            showError('Create Failed', err?.response?.data?.message || err?.message || 'Failed to create rule');
          },
        }
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteRule) return;
    deleteMutation.mutate(deleteRule.id, {
      onSuccess: () => {
        showSuccess('Rule Deleted', `Severity rule "${deleteRule.name}" was removed.`);
        setDeleteRule(null);
      },
      onError: (err: any) => {
        showError('Delete Failed', err?.response?.data?.message || err?.message || 'Failed to delete rule');
      },
    });
  };

  const handleApplyRules = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyScanId.trim()) return;

    applyMutation.mutate(applyScanId.trim(), {
      onSuccess: (res) => {
        showSuccess(
          'Severity Rules Applied',
          `Re-evaluated findings on scan ${res.scan_id}: ${res.applied} modified, ${res.cleared} reset (total ${res.total}).`
        );
        setApplyScanId('');
      },
      onError: (err: any) => {
        showError('Apply Failed', err?.response?.data?.message || err?.message || 'Failed to apply rules to scan');
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── Header Banner ──────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <SlidersHorizontal size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Severity Normalization Rules
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              Engine V2
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Deterministic rule engine for adjusting scanner finding severities, standardizing CWE / OWASP taxonomy, and normalizing vulnerability baselines across all tools.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer"
          >
            <RefreshCw size={13} strokeWidth={2.2} className={isFetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] text-white shadow-2xs hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Create Rule</span>
          </button>
        </div>
      </div>

      {/* ── KPI Strip ──────────────────────────────────────── */}
      <section aria-labelledby="rules-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="rules-kpi-title" className="sr-only">Rule Metrics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Defined Rules
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={rules.length} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Priority-ordered normalization grammar</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Active Evaluation Rules
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={activeRulesCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Applied automatically during scan ingest</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              Evaluation Model
            </span>
            <div className="mt-3 font-mono text-xl font-bold text-[var(--text-primary)]">
              Ascending Priority
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">1 = highest precedence, 10000 = lowest</span>
          </div>
        </div>
      </section>

      {/* ── On-Demand Scan Re-Evaluation Strip ──────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Play size={16} className="text-[var(--accent-primary)] shrink-0" />
          <div>
            <div className="text-xs font-bold text-[var(--text-primary)]">Re-evaluate Rules on Scan</div>
            <div className="text-[11px] text-[var(--text-muted)]">Force domain severity normalization on historical scan findings.</div>
          </div>
        </div>

        <form onSubmit={handleApplyRules} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Enter scan ID (e.g. scn_...)"
            value={applyScanId}
            onChange={(e) => setApplyScanId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
          />
          <button
            type="submit"
            disabled={applyMutation.isPending || !applyScanId.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-[var(--accent-primary)] text-white shadow-2xs hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer whitespace-nowrap"
          >
            {applyMutation.isPending ? <RefreshCw size={12} className="animate-spin" /> : <Play size={12} />}
            <span>Apply Rules</span>
          </button>
        </form>
      </div>

      {/* ── Rules Table ─────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs text-[var(--text-muted)] font-medium">Loading severity rules...</span>
          </div>
        ) : isError ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
            <ShieldAlert size={28} className="text-rose-400" />
            <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load rules</span>
            <span className="text-xs text-[var(--text-muted)] max-w-sm">
              {error instanceof Error ? error.message : 'Server returned an error fetching severity rules.'}
            </span>
          </div>
        ) : rules.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
            <SlidersHorizontal size={32} className="text-[var(--text-muted)]/40" />
            <span className="text-sm font-bold text-[var(--text-primary)]">No severity rules defined</span>
            <span className="text-xs text-[var(--text-muted)]">Click &quot;Create Rule&quot; to configure finding severity normalization.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Rule Name</th>
                  <th className="py-3 px-4">Condition Grammar</th>
                  <th className="py-3 px-4">Resulting Severity</th>
                  <th className="py-3 px-4">Taxonomy Tags</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {rules.map((rule: PlatformSeverityRule) => (
                  <tr key={rule.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[var(--accent-primary-text)]">
                      #{rule.priority}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--text-primary)]">{rule.name}</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">{rule.id}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <span className="text-[var(--accent-primary)] font-bold">{rule.condition_field}</span>{' '}
                      <span className="text-[var(--text-muted)]">{rule.condition_operator}</span>{' '}
                      <span className="text-emerald-400 font-bold">&quot;{rule.condition_value}&quot;</span>
                    </td>
                    <td className="py-3 px-4">
                      <SeverityBadge severity={rule.new_severity} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {rule.tag_cwe_id && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <Tag size={9} />
                            {rule.tag_cwe_id}
                          </span>
                        )}
                        {rule.tag_owasp_category && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                            {rule.tag_owasp_category}
                          </span>
                        )}
                        {!rule.tag_cwe_id && !rule.tag_owasp_category && <span className="text-[var(--text-muted)]">—</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {rule.is_active ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                          <CheckCircle2 size={12} />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-400">
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(rule)}
                          className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
                          title="Edit rule"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteRule(rule)}
                          className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer shadow-2xs"
                          title="Delete rule"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Create / Edit Modal ─────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xl flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-[var(--accent-primary)]" />
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  {editingRule ? 'Edit Severity Rule' : 'Create Severity Rule'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveRule} className="flex flex-col gap-3 text-xs">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1">Rule Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Elevate Log4Shell to Critical"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Priority (1-10000) *</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Target Severity *</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-bold uppercase"
                  >
                    <option value="critical">CRITICAL</option>
                    <option value="high">HIGH</option>
                    <option value="medium">MEDIUM</option>
                    <option value="low">LOW</option>
                    <option value="info">INFO</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Condition Field *</label>
                  <select
                    value={conditionField}
                    onChange={(e) => setConditionField(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                  >
                    <option value="title">title</option>
                    <option value="tool">tool</option>
                    <option value="cwe_id">cwe_id</option>
                    <option value="owasp_category">owasp_category</option>
                    <option value="all">all</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Operator *</label>
                  <select
                    value={conditionOperator}
                    onChange={(e) => setConditionOperator(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                  >
                    <option value="contains">contains</option>
                    <option value="equals">equals</option>
                    <option value="starts_with">starts_with</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1">Condition Match Value *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CVE-2021-44228 or SQL Injection"
                  value={conditionValue}
                  onChange={(e) => setConditionValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Tag CWE ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. CWE-502"
                    value={tagCweId}
                    onChange={(e) => setTagCweId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Tag OWASP Category (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. A06:2021"
                    value={tagOwaspCategory}
                    onChange={(e) => setTagOwaspCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="rule-active"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="size-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <label htmlFor="rule-active" className="font-bold text-[var(--text-primary)] cursor-pointer">
                  Rule is active and enabled for automated evaluation
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] text-white shadow-2xs hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
                >
                  {(createMutation.isPending || updateMutation.isPending) && <RefreshCw size={12} className="animate-spin" />}
                  <span>{editingRule ? 'Save Changes' : 'Create Rule'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Confirm Delete Dialog ───────────────────────────── */}
      <ActionConfirmModal
        open={Boolean(deleteRule)}
        icon={<Trash2 size={20} strokeWidth={1.5} />}
        title="Delete Severity Rule?"
        description={`Delete severity rule "${deleteRule?.name}" (${deleteRule?.id}). This will immediately prevent future finding adjustments under this rule.`}
        consequences={[
          { icon: 'lose' as const, text: 'Severity rule will be permanently deleted' },
          { icon: 'lose' as const, text: 'Future findings will not be adjusted under this rule' },
          { icon: 'lose' as const, text: 'This action cannot be undone' },
          { icon: 'neutral' as const, text: 'Historical adjustments already applied are preserved' },
        ]}
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteRule(null)}
        onOpenChange={(open) => !open && setDeleteRule(null)}
      />
    </div>
  );
}
