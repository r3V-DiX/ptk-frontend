/**
 * Canvas node and edge synchronization helpers for React Flow (@xyflow/react).
 * Prevents infinite DOM measurement loops by preserving internal `node.measured`
 * dimensions and selectively updating nodes only when IDs, external positions,
 * selection states, or data properties actually change.
 */
export function syncThreatStudioNodes(currentNodes, initialNodes, prevIncomingPositions) {
    if (currentNodes.length === 0) {
        // Initial populate: record initial incoming positions
        for (const n of initialNodes) {
            prevIncomingPositions.set(n.id, { x: n.position.x, y: n.position.y });
        }
        return { updatedNodes: initialNodes, hasChanges: initialNodes.length > 0 };
    }
    const currentMap = new Map(currentNodes.map((n) => [n.id, n]));
    let hasChanges = currentNodes.length !== initialNodes.length;
    const updatedNodes = initialNodes.map((incoming) => {
        const curr = currentMap.get(incoming.id);
        if (!curr) {
            hasChanges = true;
            prevIncomingPositions.set(incoming.id, {
                x: incoming.position.x,
                y: incoming.position.y,
            });
            return incoming;
        }
        const prevPos = prevIncomingPositions.get(incoming.id);
        if (prevPos === undefined) {
            // First time tracking this node's incoming position
            prevIncomingPositions.set(incoming.id, {
                x: incoming.position.x,
                y: incoming.position.y,
            });
        }
        const externalPosChanged = prevPos !== undefined &&
            (prevPos.x !== incoming.position.x || prevPos.y !== incoming.position.y);
        if (externalPosChanged) {
            hasChanges = true;
            prevIncomingPositions.set(incoming.id, {
                x: incoming.position.x,
                y: incoming.position.y,
            });
        }
        const currData = (curr.data || {});
        const incomingData = (incoming.data || {});
        const isSelectedChanged = curr.selected !== incoming.selected;
        const isDataChanged = currData.name !== incomingData.name ||
            currData.sensitivity_score !== incomingData.sensitivity_score ||
            currData.component_type !== incomingData.component_type ||
            (currData.locked_fields || []).length !== (incomingData.locked_fields || []).length;
        const isBoundaryChanged = curr.type === 'boundaryGroup' &&
            (currData.bounds?.x !== incomingData.bounds?.x ||
                currData.bounds?.y !== incomingData.bounds?.y ||
                currData.bounds?.width !== incomingData.bounds?.width ||
                currData.bounds?.height !== incomingData.bounds?.height ||
                currData.name !== incomingData.name ||
                currData.boundary_type !== incomingData.boundary_type);
        if (isSelectedChanged || externalPosChanged || isDataChanged || isBoundaryChanged) {
            hasChanges = true;
            return {
                ...curr,
                ...incoming,
                // Crucial: preserve local position if user dragged or layouted, unless external prop changed
                position: externalPosChanged ? incoming.position : curr.position,
                // CRUCIAL: Preserve internal measured dimensions so @xyflow/react does NOT re-measure in DOM
                measured: curr.measured,
                selected: incoming.selected,
                ...(curr.width !== undefined ? { width: curr.width } : {}),
                ...(curr.height !== undefined ? { height: curr.height } : {}),
            };
        }
        return curr;
    });
    return { updatedNodes, hasChanges };
}
export function syncThreatStudioEdges(currentEdges, initialEdges) {
    if (currentEdges.length === 0) {
        return { updatedEdges: initialEdges, hasChanges: initialEdges.length > 0 };
    }
    if (currentEdges.length !== initialEdges.length) {
        return { updatedEdges: initialEdges, hasChanges: true };
    }
    const currentMap = new Map(currentEdges.map((e) => [e.id, e]));
    let hasChanges = false;
    for (const incoming of initialEdges) {
        const curr = currentMap.get(incoming.id);
        if (!curr ||
            curr.source !== incoming.source ||
            curr.target !== incoming.target ||
            curr.label !== incoming.label ||
            curr.animated !== incoming.animated) {
            hasChanges = true;
            break;
        }
    }
    return { updatedEdges: hasChanges ? initialEdges : currentEdges, hasChanges };
}
