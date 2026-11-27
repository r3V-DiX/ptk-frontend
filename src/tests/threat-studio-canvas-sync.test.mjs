import test from 'node:test';
import assert from 'node:assert/strict';

import {
  syncThreatStudioNodes,
  syncThreatStudioEdges,
} from './compiled/canvasHelpers.js';

test('syncThreatStudioNodes preserves curr.measured and does not loop on selection change', () => {
  const prevIncomingPositions = new Map();

  const currentNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 100, y: 150 },
      data: { name: 'API Server', sensitivity_score: 3 },
      measured: { width: 210, height: 86 },
      selected: false,
    },
    {
      id: 'node-2',
      type: 'datastore',
      position: { x: 400, y: 150 },
      data: { name: 'Main DB', sensitivity_score: 5 },
      measured: { width: 210, height: 92 },
      selected: false,
    },
  ];

  // Incoming nodes from props when user selects 'node-1'
  const initialNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 0, y: 0 }, // Original incoming position from props
      data: { name: 'API Server', sensitivity_score: 3 },
      selected: true, // Selected!
    },
    {
      id: 'node-2',
      type: 'datastore',
      position: { x: 0, y: 0 },
      data: { name: 'Main DB', sensitivity_score: 5 },
      selected: false,
    },
  ];

  // Seed incoming positions
  prevIncomingPositions.set('node-1', { x: 0, y: 0 });
  prevIncomingPositions.set('node-2', { x: 0, y: 0 });

  const { updatedNodes, hasChanges } = syncThreatStudioNodes(
    currentNodes,
    initialNodes,
    prevIncomingPositions
  );

  assert.equal(hasChanges, true, 'hasChanges must be true when selection changed');
  assert.equal(updatedNodes.length, 2);

  const n1 = updatedNodes.find((n) => n.id === 'node-1');
  const n2 = updatedNodes.find((n) => n.id === 'node-2');

  // CRITICAL: measured dimensions MUST be preserved to prevent @xyflow/react infinite measurement cycle
  assert.deepEqual(n1.measured, { width: 210, height: 86 }, 'node-1 measured must be preserved');
  assert.deepEqual(n2.measured, { width: 210, height: 92 }, 'node-2 measured must be preserved');

  // CRITICAL: Local canvas position must NOT snap back to (0,0)
  assert.deepEqual(n1.position, { x: 100, y: 150 }, 'Local drag position must be preserved');
  assert.deepEqual(n2.position, { x: 400, y: 150 }, 'Local drag position must be preserved');

  // Selection states updated
  assert.equal(n1.selected, true);
  assert.equal(n2.selected, false);

  // Subsequent sync with identical selection returns hasChanges: false (NO measurement loop!)
  const secondPass = syncThreatStudioNodes(updatedNodes, initialNodes, prevIncomingPositions);
  assert.equal(secondPass.hasChanges, false, 'No further changes when selection matches');
});

test('syncThreatStudioNodes preserves existing nodes measured dimensions when a new node is added', () => {
  const prevIncomingPositions = new Map();
  prevIncomingPositions.set('node-1', { x: 10, y: 10 });

  const currentNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 10, y: 10 },
      data: { name: 'Service A' },
      measured: { width: 210, height: 86 },
      selected: false,
    },
  ];

  // A 2nd node is added
  const initialNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 10, y: 10 },
      data: { name: 'Service A' },
      selected: false,
    },
    {
      id: 'node-2',
      type: 'gateway',
      position: { x: 200, y: 10 },
      data: { name: 'API Gateway' },
      selected: false,
    },
  ];

  const { updatedNodes, hasChanges } = syncThreatStudioNodes(
    currentNodes,
    initialNodes,
    prevIncomingPositions
  );

  assert.equal(hasChanges, true);
  assert.equal(updatedNodes.length, 2);

  const n1 = updatedNodes.find((n) => n.id === 'node-1');
  const n2 = updatedNodes.find((n) => n.id === 'node-2');

  // Existing node STILL has its measured dimensions preserved!
  assert.deepEqual(n1.measured, { width: 210, height: 86 }, 'existing node measured preserved');
  assert.equal(n2.measured, undefined, 'new node will be measured once by React Flow');
});

test('syncThreatStudioNodes accepts external position changes from backend updates', () => {
  const prevIncomingPositions = new Map();
  prevIncomingPositions.set('node-1', { x: 0, y: 0 });

  const currentNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 0, y: 0 },
      data: { name: 'Auth Service' },
      measured: { width: 210, height: 86 },
      selected: false,
    },
  ];

  // External update brings new layout coordinates from backend
  const initialNodes = [
    {
      id: 'node-1',
      type: 'process',
      position: { x: 350, y: 220 }, // New position from server
      data: { name: 'Auth Service' },
      selected: false,
    },
  ];

  const { updatedNodes, hasChanges } = syncThreatStudioNodes(
    currentNodes,
    initialNodes,
    prevIncomingPositions
  );

  assert.equal(hasChanges, true);
  const n1 = updatedNodes.find((n) => n.id === 'node-1');
  assert.deepEqual(n1.position, { x: 350, y: 220 }, 'external position change applied');
  assert.deepEqual(n1.measured, { width: 210, height: 86 }, 'measured preserved during position update');
  assert.deepEqual(prevIncomingPositions.get('node-1'), { x: 350, y: 220 }, 'incoming position ref updated');
});

test('syncThreatStudioEdges preserves stable reference when edges are unchanged', () => {
  const currentEdges = [
    { id: 'edge-1', source: 'node-1', target: 'node-2', label: 'HTTPS', animated: false },
  ];
  const initialEdges = [
    { id: 'edge-1', source: 'node-1', target: 'node-2', label: 'HTTPS', animated: false },
  ];

  const result = syncThreatStudioEdges(currentEdges, initialEdges);
  assert.equal(result.hasChanges, false);
  assert.strictEqual(result.updatedEdges, currentEdges, 'Must preserve identical array reference');

  // When encryption status changes (animated toggles)
  const modifiedEdges = [
    { id: 'edge-1', source: 'node-1', target: 'node-2', label: 'HTTP', animated: true },
  ];
  const modifiedResult = syncThreatStudioEdges(currentEdges, modifiedEdges);
  assert.equal(modifiedResult.hasChanges, true);
  assert.equal(modifiedResult.updatedEdges[0].animated, true);
});

test('syncThreatStudioNodes updates boundary node when boundary bounds or coordinates change', () => {
  const prevIncomingPositions = new Map();
  prevIncomingPositions.set('boundary-1', { x: 40, y: 40 });

  const currentNodes = [
    {
      id: 'boundary-1',
      type: 'boundaryGroup',
      position: { x: 40, y: 40 },
      data: {
        id: '1',
        name: 'Public Internet',
        boundary_type: 'internet',
        bounds: { x: 40, y: 40, width: 360, height: 480 },
      },
      measured: { width: 360, height: 480 },
    },
  ];

  // Incoming boundary has newly staggered X coordinate
  const initialNodes = [
    {
      id: 'boundary-1',
      type: 'boundaryGroup',
      position: { x: 440, y: 40 },
      data: {
        id: '1',
        name: 'Public Internet',
        boundary_type: 'internet',
        bounds: { x: 440, y: 40, width: 360, height: 480 },
      },
    },
  ];

  const { updatedNodes, hasChanges } = syncThreatStudioNodes(
    currentNodes,
    initialNodes,
    prevIncomingPositions
  );

  assert.equal(hasChanges, true, 'Boundary coordinate change must trigger sync update');
  assert.equal(updatedNodes[0].position.x, 440, 'Boundary X position must update to 440');
  assert.equal(updatedNodes[0].data.bounds.x, 440);
});
