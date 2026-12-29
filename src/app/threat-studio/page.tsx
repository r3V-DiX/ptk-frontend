'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Plus,
  RefreshCw,
  AlertCircle,
  Search,
  Layers,
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useThreatModels, useDeleteThreatModel } from '@/features/threat-studio/api/useThreatModels';
import { parseApiError } from '@/features/threat-studio/api/parseApiError';
import { CreateThreatModelWizard } from '@/features/threat-studio/components/CreateThreatModelWizard';
import { ThreatStudioKpis } from '@/features/threat-studio/components/ThreatStudioKpis';
import { ThreatStudioFilterBar } from '@/features/threat-studio/components/ThreatStudioFilterBar';
import { ThreatModelCard } from '@/features/threat-studio/components/ThreatModelCard';
import { ThreatModelTable } from '@/features/threat-studio/components/ThreatModelTable';
import { DeleteThreatModelModal } from '@/features/threat-studio/components/DeleteThreatModelModal';
import { canCreate, canDeleteModel } from '@/features/threat-studio/utils/roleHelpers';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '@/features/threat-studio/constants/theme';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import type { ThreatModelListItem } from '@/features/threat-studio/types/threatStudio';

const VIEW_MODE_STORAGE_KEY = 'ptk_threat_studio_view_mode';

export default function ThreatStudioHubPage() {
  const router = useRouter();
  const { orgRole, isPlatformAdmin } = useAuth();
  const viewer = !canCreate(orgRole, isPlatformAdmin);
  const canDelete = canDeleteModel(orgRole, isPlatformAdmin);

  const { data, isLoading, error, refetch } = useThreatModels();
  const deleteMutation = useDeleteThreatModel();

  // Dialog and Modal states
  const [showWizard, setShowWizard] = useState(false);
  const [modelToDelete, setModelToDelete] = useState<ThreatModelListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [archetypeFilter, setArchetypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Load view mode preference from localStorage
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (savedMode === 'grid' || savedMode === 'table') {
        setViewMode(savedMode);
      }
    } catch {
      // Ignore localStorage errors (e.g. private browsing)
    }
  }, []);

  const handleViewModeChange = (mode: 'grid' | 'table') => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore
    }
  };

  const models = data?.items || [];
  const summary = data?.summary;

  // Filtered models computation
  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesName = m.name?.toLowerCase().includes(q);
        const matchesTargetName = m.target_name?.toLowerCase().includes(q);
        const matchesTargetHost = m.target_host?.toLowerCase().includes(q);
        const matchesArchetype = m.archetype?.toLowerCase().includes(q);
        if (!matchesName && !matchesTargetName && !matchesTargetHost && !matchesArchetype) {
          return false;
        }
      }

      // 2. Archetype Filter
      if (archetypeFilter !== 'all') {
        const norm = m.archetype?.toLowerCase().replace(/[-]/g, '_');
        if (norm !== archetypeFilter) {
          return false;
        }
      }

      // 3. Status & Scope Filter
      if (statusFilter === 'linked' && !m.target_id) return false;
      if (statusFilter === 'unlinked' && m.target_id) return false;
      if (statusFilter === 'draft' && !m.is_draft) return false;
      if (statusFilter === 'published' && m.is_draft) return false;

      return true;
    });
  }, [models, searchQuery, archetypeFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    archetypeFilter !== 'all' ||
    statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setArchetypeFilter('all');
    setStatusFilter('all');
  };

  // Deletion execution
  const handleConfirmDelete = () => {
    if (!modelToDelete) return;
    setDeleteError(null);
    deleteMutation.mutate(modelToDelete.id, {
      onSuccess: () => {
        setModelToDelete(null);
        setDeleteError(null);
      },
      onError: (err) => {
        const parsed = parseApiError(err);
        setDeleteError(parsed.message || 'Failed to delete threat model.');
      },
    });
  };

  return (
    <div className={`${TS_SURFACES.pageBg} min-h-screen p-6`}>
      <div className="mx-auto max-w-[1320px] space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="size-6 text-[var(--accent-primary-text)]" />
              <h1 className={TS_TYPOGRAPHY.pageTitle}>Threat Studio</h1>
            </div>
            <p className={`mt-1 ${TS_TYPOGRAPHY.body}`}>
              Continuous, evidence-backed architecture threat modeling &amp; pentest verification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => !viewer && setShowWizard(true)}
            disabled={viewer}
            title={viewer ? 'Viewers cannot create threat models' : undefined}
            className={`${TS_BUTTONS.primary} ${viewer ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Plus className="size-4" />
            New Threat Model
          </button>
        </div>

        {/* Wizard Dialog */}
        <CreateThreatModelWizard
          open={showWizard}
          onClose={() => setShowWizard(false)}
          onCreated={({ id }) => {
            setShowWizard(false);
            router.push(`/threat-studio/${id}`);
          }}
        />

        {/* Delete Confirmation Modal */}
        <DeleteThreatModelModal
          model={modelToDelete}
          open={Boolean(modelToDelete)}
          isDeleting={deleteMutation.isPending}
          error={deleteError}
          onClose={() => {
            if (!deleteMutation.isPending) {
              setModelToDelete(null);
              setDeleteError(null);
            }
          }}
          onConfirm={handleConfirmDelete}
        />

        {/* API Error Banner */}
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-4 text-sm text-[var(--sev-critical-text)]">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>Failed to load threat models. Please verify backend connection.</span>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sev-critical-border)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold hover:bg-[var(--bg-elevated)]"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Level 1: Executive KPI Metrics Bar */}
        <ThreatStudioKpis summary={summary} models={models} />

        {/* Level 2: Filter, Search & View Controls */}
        <div className={`${TS_SURFACES.card} p-4`}>
          <ThreatStudioFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            archetypeFilter={archetypeFilter}
            onArchetypeChange={setArchetypeFilter}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            viewMode={viewMode}
            onViewModeChange={handleViewModeChange}
            totalCount={models.length}
            filteredCount={filteredModels.length}
          />

          {/* Active filter count & reset */}
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
            <span>
              Showing <strong className="font-mono text-[var(--text-primary)]">{filteredModels.length}</strong> of{' '}
              <strong className="font-mono text-[var(--text-primary)]">{models.length}</strong> architectures
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="font-medium text-[var(--accent-primary-text)] hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Level 3: Content Workspace */}
        {isLoading ? (
          /* Loading Skeletons */
          <SkeletonContainer label="Loading threat models" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`${TS_SURFACES.card} flex flex-col justify-between p-5 gap-4`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Skeleton width={32} height={32} radius={8} />
                      <Skeleton width={96} height={12} />
                    </div>
                    <div className="flex gap-1.5">
                      <Skeleton width={48} height={20} radius={6} />
                      <Skeleton width={44} height={20} radius={6} />
                    </div>
                  </div>
                  <Skeleton width="72%" height={18} />
                  <Skeleton width="90%" height={12} />
                  <div className="flex gap-1.5 pt-1">
                    <Skeleton width={60} height={22} radius={999} />
                    <Skeleton width={60} height={22} radius={999} />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                  <Skeleton width={88} height={12} />
                  <Skeleton width={96} height={30} radius={8} />
                </div>
              </div>
            ))}
          </SkeletonContainer>
        ) : models.length === 0 ? (
          /* Zero-State: No Models Yet */
          <div className={`${TS_SURFACES.card} py-16 text-center`}>
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] shadow-xs">
              <Layers className="size-7" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
              No Threat Models Configured
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
              Begin by creating your first architecture model. You can synthesize topology directly from scan evidence or start with an archetype template.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => !viewer && setShowWizard(true)}
                disabled={viewer}
                className={TS_BUTTONS.primary}
              >
                <Plus className="size-4" />
                Create First Threat Model
              </button>
            </div>
          </div>
        ) : filteredModels.length === 0 ? (
          /* Zero Search Results */
          <div className={`${TS_SURFACES.card} py-12 text-center`}>
            <Search className="mx-auto size-9 text-[var(--text-muted)]" />
            <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
              No Matching Threat Models
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              No architectures match your current search query or filter selection.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className={`mt-4 ${TS_BUTTONS.secondary}`}
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Responsive Card Grid View */
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredModels.map((m) => (
              <ThreatModelCard
                key={m.id}
                model={m}
                canDelete={canDelete}
                onDelete={(targetModel) => {
                  setDeleteError(null);
                  setModelToDelete(targetModel);
                }}
              />
            ))}
          </div>
        ) : (
          /* Dense Table View */
          <ThreatModelTable
            models={filteredModels}
            canDelete={canDelete}
            onDelete={(targetModel) => {
              setDeleteError(null);
              setModelToDelete(targetModel);
            }}
          />
        )}
      </div>
    </div>
  );
}
