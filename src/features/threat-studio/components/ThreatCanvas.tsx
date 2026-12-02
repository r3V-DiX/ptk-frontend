'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  MarkerType,
  type Connection,
  type Edge,
  type Node,
  type OnNodeDrag,
  type MiniMapNodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Layers, Gem, Crosshair, X, ShieldCheck, ShieldAlert } from 'lucide-react';

import { ProcessNode } from './nodes/ProcessNode';
import { DatastoreNode } from './nodes/DatastoreNode';
import { GatewayNode } from './nodes/GatewayNode';
import { ExternalEntityNode } from './nodes/ExternalEntityNode';
import { BoundaryGroupNode } from './nodes/BoundaryGroupNode';
import { syncThreatStudioEdges, syncThreatStudioNodes } from '../utils/canvasHelpers';
import { layoutThreatStudioGraph } from '../utils/layoutHelpers';
import { ComponentPalette, type ComponentType } from './ComponentPalette';
import { CanvasContextMenu } from './CanvasContextMenu';

const nodeTypes = {
  process: ProcessNode,
  datastore: DatastoreNode,
  gateway: GatewayNode,
  external_entity: ExternalEntityNode,
  boundaryGroup: BoundaryGroupNode,
};

const ThreatStudioMiniMapNode = React.memo(
  ({ id, x, y, width, height, color, strokeColor, selected, className }: MiniMapNodeProps) => {
    const isBoundary = id.startsWith('boundary-') || id.startsWith('tb_');

    if (isBoundary) {
      return (
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={6}
          ry={6}
          fill="rgba(148, 163, 184, 0.05)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          className="pointer-events-none"
        />
      );
    }

    return (
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        ry={4}
        fill={color || 'var(--accent-primary)'}
        stroke={selected ? 'var(--text-primary)' : strokeColor || 'rgba(0, 0, 0, 0.3)'}
        strokeWidth={selected ? 2 : 1}
        className={className}
      />
    );
  }
);
ThreatStudioMiniMapNode.displayName = 'ThreatStudioMiniMapNode';

export interface CanvasComponent {
  id: string;
  name?: string;
  component_type?: string;
  position?: { x: number; y: number } | null;
  trust_boundary_id?: string | null;
  provenance?: string;
  confidence?: number;
  base_confidence?: number;
  effective_confidence?: number;
  freshness_status?: 'fresh' | 'stale' | 'expired' | 'manual' | 'inferred';
  evidence_age_days?: number | null;
  last_revalidated_at?: string | null;
  latest_evidence_id?: string | null;
  is_dormant?: boolean;
  evidence_refs?: string[];
  locked_fields?: string[];
  clustered_endpoint_keys?: string[];
  sensitivity_score?: number;
  technology_stack?: string[];
  has_unauthenticated_routes?: boolean;
  [key: string]: unknown;
}

export interface CanvasBoundary {
  id: string;
  name: string;
  boundary_type?: string;
  position?: { x: number; y: number } | null;
  bounds?: { x?: number; y?: number; width?: number; height?: number } | null;
  [key: string]: unknown;
}

export interface CanvasDataFlow {
  id: string;
  source_component_id: string;
  target_component_id: string;
  protocol?: string | null;
  is_encrypted?: boolean | null;
  provenance?: string;
  confidence?: number;
  [key: string]: unknown;
}

interface ThreatCanvasProps {
  components: CanvasComponent[];
  boundaries?: CanvasBoundary[];
  dataFlows: CanvasDataFlow[];
  crownJewels?: any[];
  selectedAttackPath?: any | null;
  onClearAttackPath?: () => void;
  selectedComponentId?: string | null;
  selectedFlowId?: string | null;
  onSelectComponent?: (component: CanvasComponent | null) => void;
  onSavePositions: (nodes: { id: string; position: { x: number; y: number } }[]) => void;
  onConnectFlow?: (connection: { source: string; target: string }) => void;
  onAddThreat?: (component: CanvasComponent) => void;
  onEditComponent?: (component: CanvasComponent) => void;
  onEditFlow?: (flow: CanvasDataFlow) => void;
  onSelectFlow?: (flow: CanvasDataFlow | null) => void;
  onAddBoundary?: () => void;
  onCreateComponent?: (payload: {
    name: string;
    component_type: ComponentType;
    position: { x: number; y: number };
  }) => void;
  onDeleteComponent?: (componentId: string) => void;
  onDeleteFlow?: (flowId: string) => void;
  isCreatingComponent?: boolean;
  isDraft?: boolean;
  layoutEpoch?: number;
}

function ThreatCanvasInner({
  components,
  boundaries = [],
  dataFlows,
  crownJewels = [],
  selectedAttackPath,
  onClearAttackPath,
  selectedComponentId,
  selectedFlowId,
  onSelectComponent,
  onSavePositions,
  onConnectFlow,
  onAddThreat,
  onEditComponent,
  onEditFlow,
  onSelectFlow,
  onAddBoundary,
  onCreateComponent,
  onDeleteComponent,
  onDeleteFlow,
  isCreatingComponent,
  isDraft = true,
  layoutEpoch,
}: ThreatCanvasProps) {
  const { fitView, screenToFlowPosition, setCenter } = useReactFlow();
  const [contextMenu, setContextMenu] = React.useState<{
    x: number;
    y: number;
    component: CanvasComponent;
  } | null>(null);
  const [showLegend, setShowLegend] = React.useState(false);

  // Automatically dismiss context menu if the targeted component was deleted or removed
  React.useEffect(() => {
    if (contextMenu && !components.some((c) => c.id === contextMenu.component.id)) {
      setContextMenu(null);
    }
  }, [components, contextMenu]);
  const initialNodes: Node[] = useMemo(() => {
    // 1. Trust Boundary Background Nodes (zIndex: -1) with guaranteed non-overlapping layout
    const defaultWidth = 360;
    const defaultHeight = 480;
    const defaultGap = 40;
    const defaultStartX = 40;
    const defaultStartY = 40;

    const usedPositions = new Set<string>();

    const boundaryNodes: Node[] = (boundaries || []).map((b, idx) => {
      const bBounds = b.bounds;
      const hasValidX = bBounds != null && typeof bBounds.x === 'number' && !isNaN(bBounds.x);
      const hasValidY = bBounds != null && typeof bBounds.y === 'number' && !isNaN(bBounds.y);
      const hasValidWidth = bBounds != null && typeof bBounds.width === 'number' && bBounds.width > 0;
      const hasValidHeight = bBounds != null && typeof bBounds.height === 'number' && bBounds.height > 0;

      let posX: number = hasValidX && bBounds?.x !== undefined ? bBounds.x : defaultStartX + idx * (defaultWidth + defaultGap);
      let posY: number = hasValidY && bBounds?.y !== undefined ? bBounds.y : defaultStartY;
      const width: number = hasValidWidth && bBounds?.width !== undefined ? bBounds.width : defaultWidth;
      const height: number = hasValidHeight && bBounds?.height !== undefined ? bBounds.height : defaultHeight;

      // Prevent boundary collision if multiple boundaries share the exact same coordinates (e.g. {0,0} or bounds={})
      const key = `${posX},${posY}`;
      if (usedPositions.has(key)) {
        posX = defaultStartX + idx * (defaultWidth + defaultGap);
        posY = defaultStartY;
      }
      usedPositions.add(`${posX},${posY}`);

      return {
        id: `boundary-${b.id}`,
        type: 'boundaryGroup',
        position: { x: posX, y: posY },
        data: {
          id: b.id,
          name: b.name,
          boundary_type: b.boundary_type,
          bounds: { x: posX, y: posY, width, height },
        },
        selectable: false,
        draggable: false,
        zIndex: -1,
      };
    });

    // 2. Component Nodes
    const activeHops = selectedAttackPath?.hop_components || [];
    const activeChokes = selectedAttackPath?.choke_point_ids || [];
    const jewelCompIds = new Set((crownJewels || []).map((j: any) => j.component_id));

    const compNodes: Node[] = components.map((c) => {
      const isCrownJewel = jewelCompIds.has(c.id) || (c.sensitivity_score !== undefined && c.sensitivity_score >= 4);
      const isInActivePath = Boolean(selectedAttackPath && activeHops.includes(c.id));
      const isChokePoint = Boolean(selectedAttackPath && activeChokes.includes(c.id));
      const isDimmed = Boolean(selectedAttackPath && !isInActivePath);

      return {
        id: c.id,
        type: c.component_type || 'process',
        position: c.position || { x: 0, y: 0 },
        style: isDimmed
          ? { opacity: 0.25, transition: 'opacity 0.2s ease-in-out' }
          : { transition: 'opacity 0.2s ease-in-out' },
        data: {
          id: c.id,
          name: c.name,
          component_type: c.component_type,
          provenance: c.provenance,
          locked_fields: c.locked_fields || [],
          clustered_endpoint_keys: c.clustered_endpoint_keys || [],
          sensitivity_score: c.sensitivity_score ?? 1,
          technology_stack: c.technology_stack || [],
          isCrownJewel,
          isInActivePath,
          isChokePoint,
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
      };
    });

    return [...boundaryNodes, ...compNodes];
  }, [components, boundaries, selectedComponentId, selectedAttackPath, crownJewels]);

  const initialEdges: Edge[] = useMemo(() => {
    const activeHops = selectedAttackPath?.hop_components || [];
    const activeHopEdges = new Set<string>();
    for (let i = 0; i < activeHops.length - 1; i++) {
      activeHopEdges.add(`${activeHops[i]}->${activeHops[i + 1]}`);
    }

    return dataFlows.map((f) => {
      const isEncrypted = f.is_encrypted;
      const isPathEdge = activeHopEdges.has(`${f.source_component_id}->${f.target_component_id}`);
      const isCompConnected = Boolean(
        selectedComponentId &&
          (f.source_component_id === selectedComponentId ||
            f.target_component_id === selectedComponentId)
      );
      const isFlowSelected = Boolean(selectedFlowId && f.id === selectedFlowId);
      const isDimmed = selectedAttackPath
        ? !isPathEdge
        : selectedComponentId
          ? !isCompConnected
          : selectedFlowId
            ? !isFlowSelected
            : false;

      let strokeColor = isEncrypted ? 'var(--accent-primary)' : 'var(--sev-high)';
      let strokeWidth = 2;
      let isAnimated = !isEncrypted;

      if (isPathEdge) {
        strokeColor = 'var(--sev-critical)';
        strokeWidth = 3.5;
        isAnimated = true;
      } else if (isDimmed) {
        strokeColor = 'var(--border-subtle)';
        strokeWidth = 1;
        isAnimated = false;
      }

      return {
        id: f.id,
        source: f.source_component_id,
        target: f.target_component_id,
        type: 'default',
        label: f.label ? `${f.label} (${f.protocol || 'HTTP'})` : f.protocol || '',
        animated: isAnimated,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: isPathEdge ? 18 : 14,
          height: isPathEdge ? 18 : 14,
          color: strokeColor,
        },
        style: {
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray: isPathEdge ? '6,4' : isEncrypted ? undefined : '5,5',
          opacity: isDimmed ? 0.2 : 1,
          transition: 'all 0.2s ease-in-out',
        },
        labelStyle: {
          fontSize: 10,
          fontFamily: 'var(--font-mono, monospace)',
          fill: isPathEdge ? 'var(--sev-critical)' : 'var(--text-secondary)',
          fontWeight: isPathEdge ? 700 : 600,
        },
        labelBgStyle: {
          fill: 'var(--bg-elevated)',
          fillOpacity: 0.95,
          stroke: isPathEdge ? 'var(--sev-critical-border)' : 'var(--border-subtle)',
          strokeWidth: isPathEdge ? 1.5 : 1,
        },
        labelBgPadding: [6, 3] as [number, number],
        labelBgBorderRadius: 6,
      };
    });
  }, [dataFlows, selectedAttackPath, selectedComponentId, selectedFlowId]);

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

  // Smoothly center the canvas viewport on the selected component or boundary when selected externally
  const prevSelectedIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (selectedComponentId && selectedComponentId !== prevSelectedIdRef.current) {
      prevSelectedIdRef.current = selectedComponentId;
      const targetNode = nodes.find(
        (n) => n.id === selectedComponentId || n.id === `boundary-${selectedComponentId}`
      );
      if (
        targetNode &&
        typeof targetNode.position?.x === 'number' &&
        typeof targetNode.position?.y === 'number'
      ) {
        const nodeWidth = targetNode.measured?.width ?? 210;
        const nodeHeight = targetNode.measured?.height ?? 80;
        setCenter(
          targetNode.position.x + nodeWidth / 2,
          targetNode.position.y + nodeHeight / 2,
          { duration: 500 }
        );
      }
    } else if (!selectedComponentId) {
      prevSelectedIdRef.current = null;
    }
  }, [selectedComponentId, setCenter, nodes]);

  const handleNodeDragStop: OnNodeDrag = useCallback(
    (_event, _node, allNodes) => {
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

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      onConnectFlow?.({ source: connection.source, target: connection.target });
    },
    [onConnectFlow]
  );

  const handleNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      if (!isDraft || !onDeleteComponent) return;
      for (const node of deletedNodes) {
        if (node.type !== 'boundaryGroup') {
          onDeleteComponent(node.id);
        }
      }
    },
    [isDraft, onDeleteComponent]
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      if (!isDraft || !onDeleteFlow) return;
      for (const edge of deletedEdges) {
        if (edge.id) {
          onDeleteFlow(edge.id);
        }
      }
    },
    [isDraft, onDeleteFlow]
  );

  const runAutoLayout = useCallback(async () => {
    try {
      const { updatedNodes } = await layoutThreatStudioGraph(nodes, edges, boundaries);
      setNodes(updatedNodes);

      const compPositions = updatedNodes
        .filter((n) => n.type !== 'boundaryGroup')
        .map((n) => ({ id: n.id, position: n.position }));

      if (compPositions.length > 0) {
        onSavePositions(compPositions);
      }

      window.requestAnimationFrame(() => {
        fitView({ padding: 0.2, duration: 400 });
      });
    } catch (err) {
      console.error('Auto layout failed:', err);
    }
  }, [nodes, edges, boundaries, setNodes, onSavePositions, fitView]);

  // Listen to external layout trigger from StudioHeader without callback dependency churn
  const prevEpoch = useRef(layoutEpoch);
  const runAutoLayoutRef = useRef(runAutoLayout);
  useEffect(() => {
    runAutoLayoutRef.current = runAutoLayout;
  });

  useEffect(() => {
    if (layoutEpoch !== undefined && layoutEpoch !== prevEpoch.current && layoutEpoch > 0) {
      prevEpoch.current = layoutEpoch;
      runAutoLayoutRef.current();
    }
  }, [layoutEpoch]);

  return (
    <div className="relative h-full w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] overflow-hidden shadow-xs">
      {/* Floating Active Attack Path Banner */}
      {selectedAttackPath && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-xl border border-[var(--sev-critical-border)] bg-[var(--bg-elevated)]/95 px-4 py-2 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)]">
              <Gem className="size-4" />
            </span>
            <div>
              <div className="text-[10.5px] font-bold text-[var(--sev-critical)] uppercase tracking-wider">
                Active Attack Traversal Overlay
              </div>
              <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                Target: {selectedAttackPath.crown_jewel_name || 'Crown Jewel Asset'} •{' '}
                <span className={selectedAttackPath.is_blocked ? 'text-[var(--accent-primary-text)]' : 'text-[var(--sev-critical)]'}>
                  {selectedAttackPath.is_blocked ? 'Blocked' : 'Open Attack Vector'}
                </span>
              </div>
            </div>
          </div>
          {onClearAttackPath && (
            <button
              type="button"
              onClick={onClearAttackPath}
              className="ml-2 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
            >
              <X className="size-3" />
              Clear Path
            </button>
          )}
        </div>
      )}

      {/* Collapsible Canvas Legend */}
      <div className="absolute left-3 bottom-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowLegend((prev) => !prev)}
          aria-expanded={showLegend}
          title={showLegend ? 'Hide canvas legend' : 'Show canvas legend'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 px-2.5 py-1 backdrop-blur-xs text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer transition-colors"
        >
          <Layers className="size-3 text-[var(--accent-primary-text)]" />
          <span>{showLegend ? 'Hide Legend' : 'Legend'}</span>
        </button>

        {showLegend && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/95 px-3 py-1.5 backdrop-blur-xs text-[11px] text-[var(--text-muted)] shadow-sm">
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
            <div className="flex items-center gap-1.5">
              <Gem className="size-3 text-[var(--sev-critical)]" />
              <span>Crown Jewel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Crosshair className="size-3 text-[var(--sev-high)]" />
              <span>Choke Point</span>
            </div>
          </div>
        )}
      </div>

      {onCreateComponent && (
        <div className="pointer-events-auto absolute top-3 left-3 z-20">
          <ComponentPalette
            isAdding={isCreatingComponent}
            isDraft={isDraft}
            onAddBoundary={onAddBoundary}
            onAddComponent={({ name, component_type }) =>
              onCreateComponent({ name, component_type, position: { x: 240, y: 180 } })
            }
          />
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{ type: 'default' }}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onDragOver={(e) => {
          if (!onCreateComponent) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }}
        onDrop={(e) => {
          if (!onCreateComponent) return;
          e.preventDefault();
          const compType = e.dataTransfer.getData('application/threat-studio-component') as ComponentType;
          if (!compType || !isDraft) return;
          const pos = typeof screenToFlowPosition === 'function'
            ? screenToFlowPosition({ x: e.clientX, y: e.clientY })
            : (() => {
                const bounds = e.currentTarget.getBoundingClientRect();
                return {
                  x: Math.round(e.clientX - bounds.left),
                  y: Math.round(e.clientY - bounds.top),
                };
              })();
          const label = compType.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          onCreateComponent({
            name: `New ${label}`,
            component_type: compType,
            position: { x: Math.round(pos.x), y: Math.round(pos.y) },
          });
        }}
        onNodeClick={(_, node) => {
          if (node.type !== 'boundaryGroup') {
            onSelectComponent?.((node.data.raw || node.data) as CanvasComponent);
            setContextMenu(null);
          }
        }}
        onNodeContextMenu={(event, node) => {
          if (node.type === 'boundaryGroup') {
            setContextMenu(null);
            return;
          }
          event.preventDefault();
          const comp = (node.data.raw || node.data) as CanvasComponent;
          onSelectComponent?.(comp);
          setContextMenu({ x: event.clientX, y: event.clientY, component: comp });
        }}
        onNodeDragStart={() => setContextMenu(null)}
        onMoveStart={() => setContextMenu(null)}
        onPaneContextMenu={() => setContextMenu(null)}
        onPaneClick={() => {
          onSelectComponent?.(null);
          setContextMenu(null);
        }}
        onEdgeClick={(_, edge) => {
          const flow = (dataFlows || []).find((f) => f.id === edge.id);
          if (flow) {
            if (onSelectFlow) {
              onSelectFlow(flow);
            } else {
              onEditFlow?.(flow);
            }
          }
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.8}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="var(--border-subtle)" gap={24} size={1} />
        <Controls
          className="!border !border-[var(--border-subtle)] !bg-[var(--bg-card)] !rounded-xl !shadow-sm overflow-hidden"
          showInteractive={false}
        />
        <MiniMap
          nodeComponent={ThreatStudioMiniMapNode}
          nodeColor={(node) => {
            if (node.type === 'boundaryGroup') return 'transparent';
            if (node.type === 'datastore') return '#06b6d4';
            if (node.type === 'gateway') return '#f59e0b';
            if (node.type === 'external_entity') return '#ef4444';
            return 'var(--accent-primary)';
          }}
          nodeStrokeColor={(node) => {
            if (node.type === 'boundaryGroup') return 'var(--border-strong)';
            return 'rgba(255, 255, 255, 0.2)';
          }}
          bgColor="var(--bg-card)"
          maskColor="rgba(8, 17, 31, 0.65)"
          maskStrokeColor="var(--accent-primary)"
          maskStrokeWidth={1.5}
          pannable
          zoomable
          ariaLabel="Architecture MiniMap"
          className="!border !border-[var(--border-subtle)] !bg-[var(--bg-card)] !rounded-xl !shadow-md overflow-hidden"
          style={{
            width: 180,
            height: 120,
          }}
        />
      </ReactFlow>

      {/* Floating Canvas Quick-Action Context Menu */}
      {contextMenu && (
        <CanvasContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          component={contextMenu.component}
          isDraft={isDraft}
          onClose={() => setContextMenu(null)}
          onAddThreat={onAddThreat}
          onEditComponent={onEditComponent}
          onFilterThreats={(comp) => {
            onSelectComponent?.(comp);
          }}
          onConnectFlow={(comp) => {
            onConnectFlow?.({ source: comp.id, target: '' });
          }}
          onDeleteComponent={onDeleteComponent}
        />
      )}

      {/* Scoped CSS overrides for watermark suppression and canvas controls styling */}
      <style>{`
        .react-flow__attribution {
          display: none !important;
        }
        .react-flow__controls {
          border: 1px solid var(--border-subtle) !important;
          background-color: var(--bg-card) !important;
          border-radius: 10px !important;
          overflow: hidden !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25) !important;
        }
        .react-flow__controls-button {
          background-color: var(--bg-card) !important;
          border-bottom: 1px solid var(--border-subtle) !important;
          color: var(--text-secondary) !important;
          fill: var(--text-secondary) !important;
          transition: background-color 0.15s ease, color 0.15s ease !important;
        }
        .react-flow__controls-button:last-child {
          border-bottom: none !important;
        }
        .react-flow__controls-button:hover {
          background-color: var(--bg-hover) !important;
          color: var(--text-primary) !important;
          fill: var(--text-primary) !important;
        }
        .react-flow__controls-button svg {
          fill: currentColor !important;
        }
      `}</style>
    </div>
  );
}

export function ThreatCanvas(props: ThreatCanvasProps) {
  return (
    <ReactFlowProvider>
      <ThreatCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
