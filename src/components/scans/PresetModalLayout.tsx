'use client';
// src/components/scans/PresetModalLayout.tsx
// Two-column preset selection UI — left: grouped list, right: detail panel.

import React from 'react';
import Link from 'next/link';
import {
  X, Zap, Mail, Globe, Network, Bug, Code2, Layers,
  Box, Sparkles, Sliders, Clock, AlertTriangle,
} from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { PRESETS, AIPresetSuggestion, toolLabel, type Preset } from '@/components/new-scan/components/PresetPicker';
import type { RecoveryAction } from '@/lib/utils/api-error';

const PRESET_ICONS: Record<string, React.ElementType> = {
  quick: Zap, email: Mail, recon: Globe, network: Network,
  vuln: Bug, injection: Code2, deep: Layers,
  container: Box, adaptive: Sparkles, custom: Sliders,
};

const SPEED_GROUPS = [
  { key: 'fast',   label: 'Fast',   color: 'var(--status-success)' },
  { key: 'medium', label: 'Medium', color: 'var(--sev-medium-text)' },
  { key: 'slow',   label: 'Deep',   color: 'var(--sev-high-text)' },
  { key: null,     label: 'Other',  color: 'var(--text-muted)' },
];

interface LayoutProps {
  targetHost: string;
  targetId: string;
  isGroup: boolean;
  childCount: number;
  selected: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  launching: boolean;
  onLaunch: () => void;
  customTools: string[];
  onToggleTool: (tool: string) => void;
  activeToolIds: string[];
  error: string;
  recoveryAction: RecoveryAction | null;
  warnings: string[];
  isPlatformAdmin: boolean;
}

export function PresetModalLayout({
  targetHost, targetId, isGroup, childCount, selected, onSelect,
  onClose, launching, onLaunch, customTools, onToggleTool,
  activeToolIds, error, recoveryAction, warnings, isPlatformAdmin,
}: LayoutProps) {
  const targetCount = isGroup ? childCount : 1;
  const selectedPreset: Preset | undefined = PRESETS.find(p => p.id === selected);
  const overLimit = selectedPreset?.max_targets !== null &&
    selectedPreset?.max_targets !== undefined &&
    targetCount > selectedPreset.max_targets && !isGroup;
  const canLaunch = !launching && !(selected === 'custom' && customTools.length === 0);

  const IconComp = PRESET_ICONS[selected] ?? Sliders;

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        animation: 'ptk-fade-in 0.18s ease',
      }}
    >
      <div style={{
        width: '100%', maxWidth: 740,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 32px)',
        overflow: 'hidden',
        animation: 'ptk-dialog-in 0.26s cubic-bezier(0.16,1,0.3,1)',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Select Preset</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '2px 8px', fontFamily: 'var(--font-mono)' }}>
              {isGroup ? `${childCount} targets` : targetHost}
            </span>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Body — two columns */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>

          {/* Left — preset list */}
          <div style={{ width: 232, flexShrink: 0, borderRight: '1px solid var(--border-default)', overflowY: 'auto', padding: '12px 8px' }}>
            {SPEED_GROUPS.map(group => {
              const items = PRESETS.filter(p => p.tool_category === group.key);
              if (!items.length) return null;
              return (
                <div key={group.key ?? 'other'} style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: group.color, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '2px 8px', marginBottom: 4 }}>
                    {group.label}
                  </div>
                  {items.map(preset => {
                    const isSelected = selected === preset.id;
                    const Icon = PRESET_ICONS[preset.id] ?? Sliders;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => onSelect(preset.id)}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                          padding: '7px 8px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                          border: 'none', textAlign: 'left', fontFamily: 'var(--font-sans)',
                          background: isSelected ? 'var(--accent-primary-muted)' : 'transparent',
                          color: isSelected ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          transition: 'background 0.1s',
                        }}
                      >
                        <Icon size={13} style={{ flexShrink: 0, color: isSelected ? 'var(--accent-primary)' : 'var(--text-muted)' }} aria-hidden="true" />
                        <span style={{ flex: 1, fontSize: 12, fontWeight: isSelected ? 700 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {preset.label}
                        </span>
                        {preset.estimated_minutes && (
                          <span style={{ fontSize: 9, color: 'var(--text-muted)', flexShrink: 0 }}>~{preset.estimated_minutes}m</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Right — detail panel */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
            {/* AI suggestion */}
            {!isGroup && targetId && (
              <div style={{ marginBottom: 16 }}>
                <AIPresetSuggestion targetId={targetId} onAccept={onSelect} />
              </div>
            )}

            {selectedPreset ? (
              <>
                {/* Preset hero */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary-border, rgba(99,102,241,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <IconComp size={18} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{selectedPreset.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{selectedPreset.description}</div>
                  </div>
                </div>

                {/* Best for */}
                {selectedPreset.best_for && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Best for</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{selectedPreset.best_for}</div>
                  </div>
                )}

                {/* Tools */}
                {selected !== 'custom' && selectedPreset.tools.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Tools</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {selectedPreset.tools.map(t => (
                        <span key={t} style={{ padding: '2px 8px', fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}>
                          {toolLabel(t)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                  {selectedPreset.estimated_minutes && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                      <Clock size={11} aria-hidden="true" />
                      ~{isGroup ? `${selectedPreset.estimated_minutes * childCount}m` : `${selectedPreset.estimated_minutes}m`}
                    </div>
                  )}
                  {selectedPreset.max_targets && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: overLimit ? 'var(--sev-medium-text)' : 'var(--text-muted)' }}>
                      <AlertTriangle size={11} aria-hidden="true" style={{ display: overLimit ? 'block' : 'none' }} />
                      {overLimit ? `Recommended max ${selectedPreset.max_targets} targets` : `Up to ${selectedPreset.max_targets} targets`}
                    </div>
                  )}
                </div>

                {/* Custom tool picker */}
                {selected === 'custom' && (
                  <div style={{ padding: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', marginBottom: 12 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Select tools</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {(activeToolIds.length > 0 ? activeToolIds : ['httpx','headers','cors','dmarc','dns','subfinder','takeover','nmap','nikto','wpscan','waf','tlsinfo']).map(tool => {
                        const active = customTools.includes(tool);
                        return (
                          <button key={tool} onClick={() => onToggleTool(tool)} style={{ padding: '3px 10px', fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-mono)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: 'none', color: active ? 'var(--accent-primary)' : 'var(--text-muted)', background: active ? 'var(--accent-primary-muted)' : 'var(--bg-card)', outline: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}` }}>
                            {toolLabel(tool)}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 10, color: customTools.length > 0 ? 'var(--accent-primary)' : 'var(--text-muted)', marginTop: 8 }}>
                      {customTools.length > 0 ? `${customTools.length} tool${customTools.length !== 1 ? 's' : ''} selected` : 'Select at least one tool to continue'}
                    </div>
                  </div>
                )}

                {/* Group info */}
                {isGroup && childCount > 0 && (
                  <div style={{ padding: '8px 10px', fontSize: 11, color: 'var(--text-secondary)', background: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
                    Queues {childCount} individual scan{childCount !== 1 ? 's' : ''}, one per subdomain.
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '20px 0' }}>Select a preset to see details.</div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
          {error && (
            <div style={{ padding: '8px 20px 0' }}>
              <ErrorRetryBanner error={error} compact showRequestId={false} actions={
                !isPlatformAdmin && recoveryAction
                  ? <Link href={recoveryAction.href} style={{ flexShrink: 0, padding: '4px 10px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: 'var(--text-inverse)', fontSize: 11, fontWeight: 700, textDecoration: 'none' }}>{recoveryAction.label}</Link>
                  : null
              } />
            </div>
          )}
          {warnings.length > 0 && (
            <div style={{ padding: '8px 20px 0', display: 'flex', flexDirection: 'column', gap: 3 }}>
              {warnings.map((w, i) => (
                <div key={i} style={{ padding: '5px 10px', fontSize: 11, color: 'var(--text-secondary)', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)' }}>{w}</div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
            <button onClick={onClose} style={{ padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
              Cancel
            </button>
            <button
              onClick={onLaunch}
              disabled={!canLaunch}
              style={{ padding: '7px 20px', fontSize: 12, fontWeight: 700, color: 'var(--text-inverse)', background: canLaunch ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${canLaunch ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', cursor: canLaunch ? 'pointer' : 'not-allowed', opacity: canLaunch ? 1 : 0.5, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-sans)', transition: 'all 0.12s' }}
            >
              {launching && <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />}
              {launching ? 'Launching…' : isGroup ? `Scan ${childCount} target${childCount !== 1 ? 's' : ''}` : 'Launch scan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
