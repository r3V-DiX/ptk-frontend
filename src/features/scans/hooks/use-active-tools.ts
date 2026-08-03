// src/features/scans/hooks/use-active-tools.ts
//
// Single source of truth for active tools.
// Fetches everything from GET /api/v1/tools.
// No merging with TOOLS — backend is authoritative.

import { useEffect, useState } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { ToolDefinition, ToolOptionField } from '@/lib/config/tools';

interface ApiToolFull {
  name:         string;
  label:        string;
  description:  string;
  category:     string;
  color:        string;
  enabled:      boolean;
  configurable: boolean;
  fields:       ToolOptionField[];
}

interface UseActiveToolsResult {
  tools:   ToolDefinition[];
  loading: boolean;
  error:   string | null;
}

// Temporary until backend colors are unified
const COLOR_OVERRIDES: Record<string, string> = {
  httpx:     'var(--severity-medium)',
  subfinder: 'var(--info)',
  tlsinfo:   'var(--accent)',
  nuclei:    'var(--severity-critical)',
  wpscan:    'var(--severity-high)',
  nikto:     'var(--warn)',
};

function mapApiTool(t: ApiToolFull): ToolDefinition {
  return {
    id:           t.name,
    label:        t.label,
    displayName:  t.label,
    desc:         t.description,
    color:        COLOR_OVERRIDES[t.name] ?? t.color,
    configurable: t.configurable,
    fields:       t.fields,
  };
}

// Cache (per page load)
let _cache: ToolDefinition[] | null = null;
let _inflight: Promise<ToolDefinition[]> | null = null;

async function fetchActiveTools(): Promise<ToolDefinition[]> {
  if (_cache) return _cache;
  if (_inflight) return _inflight;

  _inflight = ptkClient
    .get<{ tools: ApiToolFull[]; total: number }>('/api/v1/tools')
    .then(res => {
      const apiTools = res.data?.tools ?? [];

      const result = apiTools
        .filter(t => t.enabled)
        .map(mapApiTool);

      _cache    = result;
      _inflight = null;
      return result;
    })
    .catch(err => {
      _inflight = null;

      // Lazy fallback (only if API fails)
      console.warn('[use-active-tools] API failed, falling back to static list:', err);

      return import('@/lib/config/tools').then(m => m.TOOLS);
    });

  return _inflight;
}

export function useActiveTools(): UseActiveToolsResult {
  const [tools,   setTools]   = useState<ToolDefinition[]>(_cache ?? []);
  const [loading, setLoading] = useState(!_cache);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    if (_cache) {
      setTools(_cache);
      setLoading(false);
      return;
    }

    setLoading(true);

    fetchActiveTools()
      .then(t => {
        setTools(t);
        setLoading(false);
      })
      .catch(e => {
        setError(String(e));
        setLoading(false);
      });
  }, []);

  return { tools, loading, error };
}

export function invalidateActiveToolsCache() {
  _cache    = null;
  _inflight = null;
}