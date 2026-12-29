/**
 * Hierarchical compound graph auto-layout engine for Threat Studio using ELK (Eclipse Layout Kernel).
 * Dynamically organizes Trust Boundaries as parent containers and computes non-overlapping
 * coordinates for child components and cross-boundary data flows from left to right.
 */

import ELK from 'elkjs/lib/elk.bundled.js';
import type { Edge, Node } from '@xyflow/react';

const elk = new ELK();

const COMPONENT_DEFAULT_WIDTH = 220;
const COMPONENT_DEFAULT_HEIGHT = 86;
const BOUNDARY_MIN_WIDTH = 320;
const BOUNDARY_MIN_HEIGHT = 440;
const BOUNDARY_DEFAULT_GAP = 40;

const TIER_ORDER: Record<string, number> = {
  internet: 0,
  public: 0,
  dmz: 1,
  gateway: 1,
  vpc: 2,
  internal: 2,
  corporate_lan: 2,
  datastore: 3,
  data_tier: 3,
  database: 3,
  device: 4,
  firmware: 4,
  hardware: 4,
};

export function getBoundaryTierOrder(boundaryType?: string): number {
  if (!boundaryType) return 2;
  const key = boundaryType.toLowerCase().trim();
  return TIER_ORDER[key] ?? 2;
}

export function inferBoundaryId(
  componentType: string | undefined,
  boundaries: any[]
): string | undefined {
  if (!boundaries || boundaries.length === 0) return undefined;
  const cType = (componentType || '').toLowerCase().trim();

  if (cType === 'external_entity') {
    const match = boundaries.find((b) =>
      ['internet', 'public', 'dmz'].includes(String(b.boundary_type || '').toLowerCase())
    );
    return match?.id;
  }
  if (cType === 'gateway') {
    const match = boundaries.find((b) =>
      ['dmz', 'gateway', 'vpc'].includes(String(b.boundary_type || '').toLowerCase())
    );
    return match?.id;
  }
  if (cType === 'datastore') {
    const match = boundaries.find((b) =>
      ['data_tier', 'datastore', 'database'].includes(String(b.boundary_type || '').toLowerCase())
    );
    return match?.id;
  }
  if (cType === 'process') {
    const match = boundaries.find((b) =>
      ['vpc', 'internal', 'corporate_lan'].includes(String(b.boundary_type || '').toLowerCase())
    );
    return match?.id;
  }
  return undefined;
}

export interface LayoutGraphResult {
  updatedNodes: Node[];
  rootDimensions: { width: number; height: number };
}

/**
 * Executes compound hierarchical graph layout using ELK.
 */
export async function layoutThreatStudioGraph(
  nodes: Node[],
  edges: Edge[],
  boundaries: any[] = []
): Promise<LayoutGraphResult> {
  const compNodes = nodes.filter((n) => n.type !== 'boundaryGroup');
  const boundaryNodes = nodes.filter((n) => n.type === 'boundaryGroup');

  // Case 1: Empty Canvas or only Boundaries exist
  if (compNodes.length === 0) {
    const sortedBoundaries = [...boundaryNodes].sort((a, b) => {
      const typeA = a.data?.boundary_type as string | undefined;
      const typeB = b.data?.boundary_type as string | undefined;
      return getBoundaryTierOrder(typeA) - getBoundaryTierOrder(typeB);
    });

    const updatedNodes = sortedBoundaries.map((bn, idx) => {
      const width = (bn.data?.bounds as any)?.width || BOUNDARY_MIN_WIDTH;
      const height = (bn.data?.bounds as any)?.height || BOUNDARY_MIN_HEIGHT;
      const posX = 60 + idx * (width + BOUNDARY_DEFAULT_GAP);
      const posY = 60;
      return {
        ...bn,
        position: { x: posX, y: posY },
        data: {
          ...bn.data,
          bounds: { x: posX, y: posY, width, height },
        },
      };
    });

    return {
      updatedNodes,
      rootDimensions: {
        width: Math.max(900, updatedNodes.length * 400 + 120),
        height: 600,
      },
    };
  }

  // Case 2: Nodes exist. Map components to parent boundaries
  const boundaryChildrenMap = new Map<string, Node[]>();
  const boundaryMetaMap = new Map<string, any>();

  for (const bn of boundaryNodes) {
    const bId = String(bn.data?.id || bn.id.replace(/^boundary-/, ''));
    boundaryChildrenMap.set(bId, []);
    boundaryMetaMap.set(bId, bn);
  }

  const standaloneNodes: Node[] = [];

  for (const cn of compNodes) {
    const rawData = (cn.data?.raw || cn.data) as any;
    let bId = rawData?.boundary_id;

    // Fallback: Infer boundary from component type if not explicitly linked
    if (!bId || !boundaryChildrenMap.has(bId)) {
      bId = inferBoundaryId(rawData?.component_type || cn.type, boundaries);
    }

    if (bId && boundaryChildrenMap.has(bId)) {
      boundaryChildrenMap.get(bId)!.push(cn);
    } else {
      standaloneNodes.push(cn);
    }
  }

  // Sort boundaries by tier order for consistent compound presentation
  const sortedBoundaryIds = Array.from(boundaryChildrenMap.keys()).sort((idA, idB) => {
    const nodeA = boundaryMetaMap.get(idA);
    const nodeB = boundaryMetaMap.get(idB);
    return (
      getBoundaryTierOrder(nodeA?.data?.boundary_type) -
      getBoundaryTierOrder(nodeB?.data?.boundary_type)
    );
  });

  // Construct ELK compound hierarchy
  const elkChildren: any[] = [];

  // 1. Add standalone external nodes (e.g. public client)
  for (const sn of standaloneNodes) {
    elkChildren.push({
      id: sn.id,
      width: (sn.measured?.width as number) || COMPONENT_DEFAULT_WIDTH,
      height: (sn.measured?.height as number) || COMPONENT_DEFAULT_HEIGHT,
    });
  }

  // 2. Add boundary containers
  for (const bId of sortedBoundaryIds) {
    const children = boundaryChildrenMap.get(bId) || [];
    const bn = boundaryMetaMap.get(bId);

    if (children.length > 0) {
      elkChildren.push({
        id: `boundary-${bId}`,
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'DOWN',
          'elk.spacing.nodeNode': '36',
          'elk.padding': '[top=56,left=32,bottom=32,right=32]',
        },
        children: children.map((c) => ({
          id: c.id,
          width: (c.measured?.width as number) || COMPONENT_DEFAULT_WIDTH,
          height: (c.measured?.height as number) || COMPONENT_DEFAULT_HEIGHT,
        })),
      });
    } else if (bn) {
      // Empty boundary container retains comfortable placeholder dimensions
      elkChildren.push({
        id: `boundary-${bId}`,
        width: BOUNDARY_MIN_WIDTH,
        height: BOUNDARY_MIN_HEIGHT,
        children: [],
      });
    }
  }

  const elkGraph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '60',
      'elk.layered.spacing.nodeNodeBetweenLayers': '90',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.padding': '[top=60,left=60,bottom=60,right=60]',
    },
    children: elkChildren,
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  };

  try {
    const layouted = await elk.layout(elkGraph);

    // Map calculated positions back to React Flow nodes
    const compPositionMap = new Map<string, { x: number; y: number }>();
    const boundaryBoxMap = new Map<
      string,
      { x: number; y: number; width: number; height: number }
    >();

    for (const item of layouted.children || []) {
      const isBoundary = item.id.startsWith('boundary-');
      const absX = (item.x ?? 0) + 40;
      const absY = (item.y ?? 0) + 40;

      if (isBoundary) {
        const computedWidth = Math.max(item.width ?? BOUNDARY_MIN_WIDTH, BOUNDARY_MIN_WIDTH);
        const computedHeight = Math.max(item.height ?? BOUNDARY_MIN_HEIGHT, BOUNDARY_MIN_HEIGHT);
        boundaryBoxMap.set(item.id, {
          x: absX,
          y: absY,
          width: computedWidth,
          height: computedHeight,
        });

        // Child node positions relative to parent container
        for (const child of item.children || []) {
          compPositionMap.set(child.id, {
            x: absX + (child.x ?? 0),
            y: absY + (child.y ?? 0),
          });
        }
      } else {
        compPositionMap.set(item.id, { x: absX, y: absY });
      }
    }

    const updatedNodes = nodes.map((n) => {
      if (n.type === 'boundaryGroup') {
        const box = boundaryBoxMap.get(n.id);
        if (box) {
          return {
            ...n,
            position: { x: box.x, y: box.y },
            data: {
              ...n.data,
              bounds: box,
            },
          };
        }
        return n;
      }

      const newPos = compPositionMap.get(n.id);
      if (newPos) {
        return {
          ...n,
          position: newPos,
        };
      }
      return n;
    });

    return {
      updatedNodes,
      rootDimensions: {
        width: ((layouted as any).width ?? 1200) + 80,
        height: ((layouted as any).height ?? 800) + 80,
      },
    };
  } catch (err) {
    console.error('Compound ELK auto-layout error:', err);
    return {
      updatedNodes: nodes,
      rootDimensions: { width: 1200, height: 800 },
    };
  }
}
