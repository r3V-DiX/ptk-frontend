// Path: src/components/new-scan/components/TargetInventory.tsx
// Exact Workspace Inventory matching pentoolkit-target-scope.html with Real API Data

'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { targetsAPI, type ApiTarget } from '@/features/targets/services/targets.service';
import { Drawer } from '@/components/ui/Drawer';
import { OwnershipVerificationPanel } from '@/features/targets/components/OwnershipVerificationPanel';
import { relativeTime } from '@/lib/utils/time';
import { classifyTarget } from './TargetStep';

export interface TargetInventoryProps {
  selectedHosts: Set<string>;
  onToggleAsset: (asset: ApiTarget) => void;
  onToggleVisible: (visibleAssets: ApiTarget[], selectAll: boolean) => void;
  onClearSelection: () => void;
  selectedCount: number;
}

type FilterTab = 'all' | 'ok' | 'no';
type SortField = 'name' | 'v' | 'last';

const ago = (dateStr?: string | null) => {
  if (!dateStr) return 'Never';
  return relativeTime(dateStr);
};

// Delay before the drawer auto-closes after a successful verification, so the success state is visible.
const VERIFIED_CLOSE_DELAY_MS = 1200;

export function TargetInventory({
  selectedHosts,
  onToggleAsset,
  onToggleVisible,
  onClearSelection,
  selectedCount,
}: TargetInventoryProps) {
  const [assets, setAssets] = useState<ApiTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortField, setSortField] = useState<SortField>('v');
  const [sortDir, setSortDir] = useState<1 | -1>(1);

  // Ownership verification drawer: verifies in place so wizard state (selection, inputs, mode) is untouched.
  const [verifyAsset, setVerifyAsset] = useState<ApiTarget | null>(null);
  const verifyCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeVerification = useCallback(() => {
    if (verifyCloseTimer.current) {
      clearTimeout(verifyCloseTimer.current);
      verifyCloseTimer.current = null;
    }
    setVerifyAsset(null);
  }, []);

  // The drawer is modal, so no auto-close timer can be pending when a row's status is clicked.
  const openVerification = setVerifyAsset;

  const handleVerified = useCallback(() => {
    const verifiedId = verifyAsset?.id;
    if (!verifiedId) return;
    // Reflect the server-confirmed status immediately, then re-sync the inventory from the API.
    setAssets((prev) => prev.map((a) => (a.id === verifiedId ? { ...a, is_verified: true } : a)));
    targetsAPI
      .list({ limit: 200 })
      .then((res) => setAssets(res.items || []))
      .catch((err) => console.error('Failed to refresh workspace targets:', err));
    if (verifyCloseTimer.current) clearTimeout(verifyCloseTimer.current);
    verifyCloseTimer.current = setTimeout(() => {
      verifyCloseTimer.current = null;
      setVerifyAsset(null);
    }, VERIFIED_CLOSE_DELAY_MS);
  }, [verifyAsset?.id]);

  useEffect(
    () => () => {
      if (verifyCloseTimer.current) clearTimeout(verifyCloseTimer.current);
    },
    [],
  );

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const tabAllRef = useRef<HTMLButtonElement | null>(null);
  const tabVerRef = useRef<HTMLButtonElement | null>(null);
  const tabUnvRef = useRef<HTMLButtonElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevPositions = useRef<Map<string, number>>(new Map());

  // Fetch real workspace inventory
  useEffect(() => {
    let mounted = true;
    const fetchAssets = async () => {
      try {
        setLoading(true);
        const res = await targetsAPI.list({ limit: 200 });
        if (mounted) {
          setAssets(res.items || []);
        }
      } catch (err) {
        console.error('Failed to load workspace targets:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchAssets();
    return () => {
      mounted = false;
    };
  }, []);

  // Global '/' keyboard listener to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      const matchesSearch =
        !q ||
        asset.host.toLowerCase().includes(q) ||
        (asset.name && asset.name.toLowerCase().includes(q));

      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'ok' ? Boolean(asset.is_verified) : !asset.is_verified);

      return matchesSearch && matchesTab;
    });
  }, [assets, searchQuery, activeTab]);

  // Sorted assets
  const sortedAssets = useMemo(() => {
    const list = [...filteredAssets];
    list.sort((a, b) => {
      if (sortField === 'name') {
        return a.host.localeCompare(b.host) * sortDir;
      }
      if (sortField === 'v') {
        const vA = a.is_verified ? 1 : 0;
        const vB = b.is_verified ? 1 : 0;
        if (vA !== vB) return (vB - vA) * sortDir;
        return a.host.localeCompare(b.host);
      }
      if (sortField === 'last') {
        const tA = a.last_scanned_at ? new Date(a.last_scanned_at).getTime() : 0;
        const tB = b.last_scanned_at ? new Date(b.last_scanned_at).getTime() : 0;
        if (tA !== tB) return (tB - tA) * sortDir;
        return a.host.localeCompare(b.host);
      }
      return 0;
    });
    return list;
  }, [filteredAssets, sortField, sortDir]);

  // FLIP row reorder animation
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || loading) return;

    sortedAssets.forEach((asset) => {
      const el = rowRefs.current.get(asset.id);
      if (!el) return;

      const prevTop = prevPositions.current.get(asset.id);
      const newTop = el.getBoundingClientRect().top;

      if (prevTop !== undefined && Math.abs(prevTop - newTop) > 1) {
        const dy = prevTop - newTop;
        el.animate(
          [
            { transform: `translateY(${dy}px)` },
            { transform: 'none' },
          ],
          {
            duration: 420,
            easing: 'cubic-bezier(.22,.8,.3,1)',
          }
        );
      }
    });

    const newPos = new Map<string, number>();
    sortedAssets.forEach((asset) => {
      const el = rowRefs.current.get(asset.id);
      if (el) {
        newPos.set(asset.id, el.getBoundingClientRect().top);
      }
    });
    prevPositions.current = newPos;
  }, [sortedAssets, loading]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 1 ? -1 : 1));
    } else {
      setSortField(field);
      setSortDir(1);
    }
  };

  const visibleSelectedCount = useMemo(() => {
    return sortedAssets.filter((a) => selectedHosts.has(a.host.trim().toLowerCase())).length;
  }, [sortedAssets, selectedHosts]);

  const masterCheckboxState: 'true' | 'false' | 'mixed' = useMemo(() => {
    if (sortedAssets.length === 0 || visibleSelectedCount === 0) return 'false';
    if (visibleSelectedCount === sortedAssets.length) return 'true';
    return 'mixed';
  }, [sortedAssets.length, visibleSelectedCount]);

  const handleMasterCheckboxClick = () => {
    const allSelected = masterCheckboxState === 'true';
    onToggleVisible(sortedAssets, !allSelected);
  };

  const verifiedCount = useMemo(() => assets.filter((a) => a.is_verified).length, [assets]);
  const unverifiedCount = assets.length - verifiedCount;

  // Sliding pill for tabs
  const [tabPillStyle, setTabPillStyle] = useState<{ width: number; transform: string }>({
    width: 0,
    transform: 'translateX(0px)',
  });

  useEffect(() => {
    const currentTabRef =
      activeTab === 'all'
        ? tabAllRef.current
        : activeTab === 'ok'
        ? tabVerRef.current
        : tabUnvRef.current;

    if (currentTabRef) {
      setTabPillStyle({
        width: currentTabRef.offsetWidth,
        transform: `translateX(${currentTabRef.offsetLeft}px)`,
      });
    }
  }, [activeTab, assets.length]);

  return (
    <div className="inv">
      <div className="ih">
        <h3>
          Workspace inventory
          <small id="tot">
            {sortedAssets.length === assets.length
              ? `${assets.length} assets`
              : `${sortedAssets.length} of ${assets.length}`}
          </small>
        </h3>
        <span className="sel">
          <span id="selc">{selectedCount} selected</span>
          <button
            className="lk"
            id="clrs"
            disabled={!selectedCount}
            onClick={onClearSelection}
          >
            Clear selection
          </button>
        </span>
      </div>

      <div className="ft">
        <div className="tabs" id="ftabs" role="group" aria-label="Filter assets">
          <span
            className="tp"
            style={
              tabPillStyle.width > 0
                ? { width: `${tabPillStyle.width}px`, transform: tabPillStyle.transform }
                : undefined
            }
          />
          <button
            ref={tabAllRef}
            data-f="all"
            aria-pressed={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
          >
            All <em id="fa">{assets.length}</em>
          </button>
          <button
            ref={tabVerRef}
            data-f="ok"
            aria-pressed={activeTab === 'ok'}
            onClick={() => setActiveTab('ok')}
          >
            Verified <em id="fo">{verifiedCount}</em>
          </button>
          <button
            ref={tabUnvRef}
            data-f="no"
            aria-pressed={activeTab === 'no'}
            onClick={() => setActiveTab('no')}
          >
            Unverified <em id="fu">{unverifiedCount}</em>
          </button>
        </div>

        <label className="srch">
          <svg className="ico" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            ref={searchInputRef}
            id="q"
            placeholder="Search assets"
            aria-label="Search assets"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                setSearchQuery('');
              }
            }}
          />
          <kbd id="srchk" hidden={!!searchQuery}>
            /
          </kbd>
          <button
            className="sx"
            id="qx"
            hidden={!searchQuery}
            aria-label="Clear search"
            onClick={() => {
              setSearchQuery('');
              searchInputRef.current?.focus();
            }}
          >
            <svg className="ico" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </label>
      </div>

      <div className="tbl">
        <div className="th">
          <button
            className="hcw"
            id="hcb"
            role="checkbox"
            aria-checked={masterCheckboxState}
            aria-label="Select all visible assets"
            disabled={sortedAssets.length === 0}
            onClick={handleMasterCheckboxClick}
          >
            <span className="cb">
              <svg viewBox="0 0 24 24">
                <path d="M5 12l5 5L19 7" />
              </svg>
              <i className="mi" />
            </span>
          </button>

          <button
            className="sb"
            data-sort="name"
            data-a={sortField === 'name'}
            data-d={sortField === 'name' ? sortDir : 1}
            onClick={() => handleSort('name')}
          >
            Asset
            <svg className="ico sa" viewBox="0 0 24 24">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>

          <span className="hty">Type</span>

          <button
            className="sb"
            data-sort="v"
            data-a={sortField === 'v'}
            data-d={sortField === 'v' ? sortDir : 1}
            onClick={() => handleSort('v')}
          >
            Verification
            <svg className="ico sa" viewBox="0 0 24 24">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>

          <button
            className="sb hls"
            data-sort="last"
            data-a={sortField === 'last'}
            data-d={sortField === 'last' ? sortDir : 1}
            onClick={() => handleSort('last')}
          >
            Last scanned
            <svg className="ico sa" viewBox="0 0 24 24">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </div>

        <div className="rows" id="rows" role="group" aria-label="Workspace assets">
          {loading && (
            <>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={`sk-${i}`} className="sk">
                  <i style={{ width: '16px' }} />
                  <i style={{ width: '68%' }} />
                  <i style={{ width: '44px' }} />
                  <i style={{ width: '70px' }} />
                  <i style={{ width: '50px' }} />
                </div>
              ))}
            </>
          )}

          {!loading && sortedAssets.length === 0 && (
            <div className="none" id="none">
              <svg className="ico" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
              <b>No assets match</b>
              <span>Try another search or filter.</span>
              <button
                className="lk"
                data-fclr="1"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('all');
                }}
              >
                Clear filters
              </button>
            </div>
          )}

          {!loading &&
            sortedAssets.map((asset) => {
              const isChecked = selectedHosts.has(asset.host.trim().toLowerCase());
              const classified = classifyTarget(asset.host);
              const canVerify = !asset.is_verified && !asset.is_group;
              const assetType =
                classified?.type === 'domain'
                  ? 'Domain'
                  : classified?.type === 'ip'
                  ? 'IP'
                  : classified?.type === 'cidr'
                  ? 'CIDR'
                  : classified?.type === 'url'
                  ? 'URL'
                  : '—';

              return (
                <button
                  key={asset.id}
                  ref={(el) => {
                    if (el) rowRefs.current.set(asset.id, el);
                    else rowRefs.current.delete(asset.id);
                  }}
                  className="ar"
                  role="checkbox"
                  aria-checked={isChecked}
                  data-id={asset.id}
                  onClick={() => onToggleAsset(asset)}
                >
                  <span className="cb">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12l5 5L19 7" />
                    </svg>
                  </span>
                  <span className="as">
                    <b>{asset.host}</b>
                    <small>{asset.name || ''}</small>
                  </span>
                  <span className="ty">{assetType}</span>
                  <span
                    className={`vs ${asset.is_verified ? '' : 'no'}${canVerify ? ' is-link' : ''}`}
                    {...(canVerify
                      ? {
                          role: 'button',
                          tabIndex: 0,
                          title: 'Verify ownership',
                          'aria-haspopup': 'dialog' as const,
                          'aria-label': `Verify ownership of ${asset.host}`,
                          onClick: (e: React.MouseEvent) => {
                            e.stopPropagation();
                            openVerification(asset);
                          },
                          onKeyDown: (e: React.KeyboardEvent) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              openVerification(asset);
                            }
                          },
                        }
                      : {})}
                  >
                    {asset.is_verified ? (
                      <svg className="ico" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
                      </svg>
                    ) : (
                      <svg className="ico" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 8v5M12 16.2h.01" />
                      </svg>
                    )}
                    {asset.is_verified ? 'Verified' : 'Unverified'}
                  </span>
                  <span className="ls">{ago(asset.last_scanned_at)}</span>
                </button>
              );
            })}
        </div>
      </div>

      <Drawer
        open={verifyAsset !== null}
        onClose={closeVerification}
        size="lg"
        title="Ownership verification"
        description={
          verifyAsset
            ? `Verify ${verifyAsset.host} to include it in this scan. Your scan setup is kept.`
            : undefined
        }
        className="ns-verify-drawer"
      >
        {verifyAsset && (
          <OwnershipVerificationPanel
            key={verifyAsset.id}
            targetId={verifyAsset.id}
            targetHost={verifyAsset.host}
            onVerified={handleVerified}
          />
        )}
      </Drawer>
    </div>
  );
}

export default TargetInventory;
