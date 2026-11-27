'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  MarkerType,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ELK from 'elkjs/lib/elk.bundled.js';
import { Sparkles, Layers } from 'lucide-react';

import { ProcessNode } from './nodes/ProcessNode';
import { DatastoreNode } from './nodes/DatastoreNode';
import { GatewayNode } from './nodes/GatewayNode';
import { ExternalEntityNode } from './nodes/ExternalEntityNode';
import { BoundaryGroupNode } from './nodes/BoundaryGroupNode';
import { TS_BUTTONS } from '../constants/theme';
import { syncThreatStudioEdges, syncThreatStudioNodes } from '../utils/canvasHelpers';

const elk = new ELK();

const nodeTypes = {
  process: ProcessNode,
  datastore: DatastoreNode,
  gateway: GatewayNode,
  external_entity: ExternalEntityNode,
  boundaryGroup: BoundaryGroupNode,
};

interface ThreatCanvasProps {
  components: any[];
  boundaries?: any[];
  dataFlows: any[];
  selectedComponentId?: string | null;
  onSelectComponent?: (component: any | null) => void;
  onSavePositions: (nodes: { id: string; position: { x: number; y: number } }[]) => void;
  layoutEpoch?: number;
}

export function ThreatCanvas({
  components,
  boundaries = [],
  dataFlows,
  selectedComponentId,
  onSelectComponent,
  onSavePositions,
  layoutEpoch,
}: ThreatCanvasProps) {
  const initialNodes: Node[] = useMemo(() => {
    // 1. Trust Boundary Background Nodes (zIndex: -1)
    const boundaryNodes: Node[] = (boundaries || []).map((b) => ({
      id: `boundary-${b.id}`,
      type: 'boundaryGroup',
      position: { x: b.bounds?.x ?? 0, y: b.bounds?.y ?? 0 },
      data: {
        name: b.name,
        boundary_type: b.boundary_type,
        bounds: b.bounds,
      },
      selectable: false,
      draggable: false,
      zIndex: -1,
    }));

    // 2. Component Nodes
    const compNodes: Node[] = components.map((c) => ({
      id: c.id,
      type: c.component_type || 'process',
      position: c.position || { x: 0, y: 0 },
      data: {
        id: c.id,
        name: c.name,
        component_type: c.component_type,
        provenance: c.provenance,
        locked_fields: c.locked_fields || [],
        clustered_endpoint_keys: c.clustered_endpoint_keys || [],
        sensitivity_score: c.sensitivity_score ?? 1,
        technology_stack: c.technology_stack || [],
        has_unauthenticated_routes:
          c.has_unauthenticated_routes ||
          (c.clustered_endpoint_keys || []).some(
            (k: string) =>
              k.toLowerCase().includes('public') ||
              k.toLowerCase().includes('auth') ||
              k.toLowerCase().includes('login')
          ),
        raw: c,
      },
      selected: c.id === selectedComponentId,
    }));

    return [...boundaryNodes, ...compNodes];
  }, [components, boundaries, selectedComponentId]);

  const initialEdges: Edge[] = useMemo(
    () =>
      dataFlows.map((f) => {
        const isEncrypted = f.is_encrypted;
        return {
          id: f.id,
          source: f.source_component_id,
          target: f.target_component_id,
          type: 'smoothstep',
          label: f.label ? `${f.label} (${f.protocol || 'HTTP'})` : f.protocol || '',
          animated: !isEncrypted,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: isEncrypted ? 'var(--accent-primary)' : 'var(--sev-high)',
          },
          style: {
            stroke: isEncrypted ? 'var(--accent-primary)' : 'var(--sev-high)',
            strokeWidth: 2,
            strokeDasharray: isEncrypted ? undefined : '5,5',
          },
          labelStyle: {
            fontSize: 10,
            fontFamily: 'var(--font-mono, monospace)',
            fill: 'var(--text-secondary)',
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: 'var(--bg-elevated)',
            fillOpacity: 0.95,
            stroke: 'var(--border-subtle)',
            strokeWidth: 1,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
        };
      }),
    [dataFlows]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  // Track previous incoming positions to distinguish external prop updates from internal user drags
  const prevIncomingPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  // Clear pending debounce timers on unmount to prevent state updates on unmounted component
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Safely sync initialNodes preserving internal React Flow measurements to prevent infinite re-render loops
  useEffect(() => {
    setNodes((currentNodes) => {
      const { updatedNodes, hasChanges } = syncThreatStudioNodes(
        currentNodes,
        initialNodes,
        prevIncomingPositionsRef.current
      );
      return hasChanges ? updatedNodes : currentNodes;
    });
  }, [initialNodes, setNodes]);

  // Safely sync initialEdges only when structure changes
  useEffect(() => {
    setEdges((currentEdges) => {
      const { updatedEdges, hasChanges } = syncThreatStudioEdges(currentEdges, initialEdges);
      return hasChanges ? updatedEdges : currentEdges;
    });
  }, [initialEdges, setEdges]);

  const handleNodeDragStop = useCallback(
    (_: any, __: Node, allNodes: Node[]) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const compPositions = allNodes
          .filter((n) => n.type !== 'boundaryGroup')
          .map((n) => ({ id: n.id, position: n.position }));
        onSavePositions(compPositions);
      }, 750);
    },
    [onSavePositions]
  );

  const runAutoLayout = useCallback(async () => {
    const compNodes = nodes.filter((n) => n.type !== 'boundaryGroup');
    const compEdges = edges;

    const graph = {
      id: 'root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': 'RIGHT',
        'elk.spacing.nodeNode': '60',
        'elk.layered.spacing.nodeNodeBetweenLayers': '90',
        'elk.padding': '[top=60,left=60,bottom=60,right=60]',
      },
      children: compNodes.map((n) => ({ id: n.id, width: 220, height: 80 })),
      edges: compEdges.map((e) => ({ id: e.id, sources: [e.source], targets: [e.target] })),
    };

    try {
      const layouted = await elk.layout(graph);
      const updated = nodes.map((n) => {
        const found = layouted.children?.find((c) => c.id === n.id);
        return found ? { ...n, position: { x: (found.x ?? 0) + 40, y: (found.y ?? 0) + 40 } } : n;
      });
      setNodes(updated);
      onSavePositions(
        updated
          .filter((n) => n.type !== 'boundaryGroup')
          .map((n) => ({ id: n.id, position: n.position }))
      );
    } catch (err) {
      console.error('Auto layout failed:', err);
    }
  }, [nodes, edges, setNodes, onSavePositions]);

  // Listen to external layout trigger from StudioHeader without callback dependency churn
  const prevEpoch = useRef(layoutEpoch);
  const runAutoLayoutRef = useRef(runAutoLayout);
  runAutoLayoutRef.current = runAutoLayout;

  useEffect(() => {
    if (layoutEpoch !== undefined && layoutEpoch !== prevEpoch.current && layoutEpoch > 0) {
      prevEpoch.current = layoutEpoch;
      runAutoLayoutRef.current();
    }
  }, [layoutEpoch]);

  return (
    <div className="relative h-full w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] overflow-hidden shadow-xs">
      {/* Canvas top-right quick controls */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={runAutoLayout}
          className={`${TS_BUTTONS.secondary} !h-8 !px-2.5 !text-xs !rounded-lg shadow-sm`}
          title="Auto-arrange nodes hierarchically (ELK)"
        >
          <Sparkles className="size-3.5 text-[var(--accent-primary-text)]" />
          Auto-Layout
        </button>
      </div>

      {/* Canvas legend */}
      <div className="absolute left-3 bottom-3 z-10 flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 px-3 py-1.5 backdrop-blur-xs text-[11px] text-[var(--text-muted)] pointer-events-none">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[var(--accent-primary)]" />
          <span>Encrypted Flow</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[var(--sev-high)]" />
          <span>Plaintext Flow</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Layers className="size-3 text-[var(--text-muted)]" />
          <span>Trust Boundary</span>
        </div>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodeClick={(_, node) => {
          if (node.type !== 'boundaryGroup') {
            onSelectComponent?.(node.data.raw || node.data);
          }
        }}
        onPaneClick={() => onSelectComponent?.(null)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.8}
      >
        <Background color="var(--border-subtle)" gap={24} size={1} />
        <Controls
          className="!border !border-[var(--border-subtle)] !bg-[var(--bg-card)] !rounded-xl !shadow-sm overflow-hidden"
          showInteractive={false}
        />
        <MiniMap
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
          }}
          nodeColor={(node) => {
            if (node.type === 'boundaryGroup') return 'transparent';
            if (node.type === 'datastore') return 'var(--sev-medium)';
            if (node.type === 'external_entity') return 'var(--sev-critical)';
            return 'var(--accent-primary)';
          }}
          maskColor="var(--bg-overlay)"
        />
      </ReactFlow>
    </div>
  );
}
