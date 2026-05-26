'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Search, X, Check } from 'lucide-react';
import {
  getTool, getToolDefaults,
  type ToolDefinition, type ToolOptionField,
} from '@/lib/config/tools';
import { FieldView } from '@/components/new-scan/shared';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';

interface Props {
  selectedTools: string[];
  options: Record<string, Record<string, any>>;
  onCheck: (id: string) => void;
  onFieldChange: (toolId: string, key: string, val: any) => void;
  getNonDefaults: (id: string) => number;
}

function ToolCard({ tool, selected, active, onToggle, onFocus }: {
  tool: ToolDefinition; selected: boolean; active: boolean;
  onToggle: () => void; onFocus: () => void;
}) {
  return (
    <div
      onClick={onFocus}
      style={{
        padding: '8px 10px', borderRadius: 'var(--radius-sm)',
        border: active
          ? '1.5px solid var(--accent-primary)'
          : selected
            ? '1px solid var(--accent-border)'
            : '1px solid var(--border-default)',
        backgroundColor: active
          ? 'var(--accent-subtle)'
          : selected
            ? 'var(--accent-subtle)'
            : 'var(--bg-card)',
        cursor: 'pointer', transition: 'all var(--transition-fast)',
        display: 'flex', alignItems: 'center', gap: 8, userSelect: 'none',
      }}
    >
      <div
        onClick={e => { e.stopPropagation(); onToggle(); }}
        style={{
          width: 14, height: 14, borderRadius: 'var(--radius-xs)', flexShrink: 0,
          border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
          backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', transition: 'all var(--transition-fast)',
        }}
      >
        {selected && <Check size={8} color="var(--text-inverse)" strokeWidth={2.5} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, margin: 0,
          color: (active || selected) ? 'var(--accent-primary)' : 'var(--text-primary)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {tool.label}
        </p>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 11, margin: 0,
          color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {tool.desc}
        </p>
      </div>
    </div>
  );
}

export default function ScheduleToolsStep({ selectedTools, options, onCheck, onFieldChange, getNonDefaults }: Props) {
  const [search, setSearch] = useState('');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const { tools: allTools } = useActiveTools();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allTools;
    return allTools.filter(t =>
      t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)
    );
  }, [search, allTools]);

  const handleToggle = useCallback((id: string) => {
    onCheck(id);
    if (!selectedTools.includes(id)) setActiveToolId(id);
    else if (activeToolId === id) setActiveToolId(null);
  }, [onCheck, selectedTools, activeToolId]);

  const handleFocus = useCallback((id: string) => {
    if (!selectedTools.includes(id)) onCheck(id);
    setActiveToolId(id);
  }, [onCheck, selectedTools]);

  const handleReset = () => {
    if (!activeToolId) return;
    const tool = getTool(activeToolId);
    if (!tool) return;
    const defaults = getToolDefaults(activeToolId);
    tool.fields.forEach(f => onFieldChange(activeToolId, f.key, defaults[f.key] ?? f.default));
  };

  const activeTool = activeToolId ? (allTools.find(t => t.id === activeToolId) ?? getTool(activeToolId)) : null;
  const activeSelected = activeToolId !== null && selectedTools.includes(activeToolId);

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Left — tool selection */}
      <div style={{
        width: '50%', display: 'flex', flexDirection: 'column',
        borderRight: '1px solid var(--border-default)', overflow: 'hidden',
      }}>
        {/* Search */}
        <div style={{
          height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8,
          padding: '0 14px', borderBottom: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
        }}>
          <Search size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tools..."
            style={{
              flex: 1, border: 'none', outline: 'none', background: 'transparent',
              fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)',
            }}
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              color: 'var(--text-muted)', display: 'flex',
            }}>
              <X size={12} />
            </button>
          )}
        </div>

        {/* Tool list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {filtered.map(tool => (
            <ToolCard
              key={tool.id}
              tool={tool}
              selected={selectedTools.includes(tool.id)}
              active={activeToolId === tool.id}
              onToggle={() => handleToggle(tool.id)}
              onFocus={() => handleFocus(tool.id)}
            />
          ))}
          {filtered.length === 0 && (
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
              textAlign: 'center', padding: '20px 0',
            }}>
              No tools match &quot;{search}&quot;
            </p>
          )}
        </div>

        {/* Footer */}
        <div style={{
          height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10,
          padding: '0 14px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
        }}>
          <span style={{
            fontFamily: 'var(--font-sans)', fontSize: 10, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-muted)',
          }}>
            Select:
          </span>
          <button type="button" onClick={() => allTools.forEach(t => { if (!selectedTools.includes(t.id)) onCheck(t.id); })} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--accent-primary)',
          }}>
            All
          </button>
          <button type="button" onClick={() => allTools.forEach(t => { if (selectedTools.includes(t.id)) onCheck(t.id); })} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)',
          }}>
            None
          </button>
          {selectedTools.length > 0 && (
            <span style={{
              marginLeft: 'auto', fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
              padding: '2px 8px', borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
            }}>
              {selectedTools.length}
            </span>
          )}
        </div>
      </div>

      {/* Right — config */}
      <div style={{
        width: '50%', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', backgroundColor: 'var(--bg-primary)',
      }}>
        {activeSelected && activeTool ? (
          <>
            <div style={{
              padding: '12px 16px', borderBottom: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600,
                  color: 'var(--text-primary)', margin: '0 0 2px 0',
                }}>
                  {activeTool.label}
                </p>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: 0,
                }}>
                  {activeTool.desc}
                </p>
              </div>
              {getNonDefaults(activeToolId!) > 0 && (
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                  color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
                }}>
                  {getNonDefaults(activeToolId!)} modified
                </span>
              )}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeTool.fields.length > 0 ? (
                <>
                  {activeTool.fields.map((field: ToolOptionField) => (
                    <FieldView
                      key={field.key}
                      field={field}
                      value={(options[activeToolId!] ?? {})[field.key] !== undefined
                        ? (options[activeToolId!] ?? {})[field.key]
                        : field.default}
                      onChange={(k, v) => onFieldChange(activeToolId!, k, v)}
                    />
                  ))}
                  {getNonDefaults(activeToolId!) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                      <button type="button" onClick={handleReset} style={{
                        background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                        fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
                      }}>
                        Reset to defaults
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{
                  display: 'flex', gap: 12, padding: '14px 16px',
                  borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                  backgroundColor: 'var(--accent-subtle)', marginTop: 4,
                }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backgroundColor: 'var(--accent-primary)',
                  }}>
                    <Check size={12} color="var(--text-inverse)" strokeWidth={2.5} />
                  </div>
                  <div>
                    <p style={{
                      fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
                      color: 'var(--text-primary)', marginBottom: 4,
                    }}>
                      No configuration needed
                    </p>
                    <p style={{
                      fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6,
                    }}>
                      {activeTool.label} runs with optimised built-in defaults.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 12,
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 'var(--radius-md)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)',
            }}>
              <Search size={18} color="var(--text-muted)" />
            </div>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
              color: 'var(--text-muted)', textAlign: 'center',
            }}>
              Select a tool to configure
            </p>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 12,
              color: 'var(--text-muted)', textAlign: 'center',
            }}>
              Check a tool on the left, then click to configure
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
