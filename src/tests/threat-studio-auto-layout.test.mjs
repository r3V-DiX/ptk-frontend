import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getBoundaryTierOrder,
  inferBoundaryId,
  layoutThreatStudioGraph,
} from './compiled/layoutHelpers.js';

test('getBoundaryTierOrder assigns correct security tier precedence', () => {
  assert.equal(getBoundaryTierOrder('internet'), 0);
  assert.equal(getBoundaryTierOrder('public'), 0);
  assert.equal(getBoundaryTierOrder('dmz'), 1);
  assert.equal(getBoundaryTierOrder('gateway'), 1);
  assert.equal(getBoundaryTierOrder('vpc'), 2);
  assert.equal(getBoundaryTierOrder('corporate_lan'), 2);
  assert.equal(getBoundaryTierOrder('data_tier'), 3);
  assert.equal(getBoundaryTierOrder('datastore'), 3);
  assert.equal(getBoundaryTierOrder('firmware'), 4);
});

test('inferBoundaryId maps component type to appropriate security boundary', () => {
  const boundaries = [
    { id: 'b_net', name: 'Public Internet', boundary_type: 'internet' },
    { id: 'b_vpc', name: 'VPC App Tier', boundary_type: 'vpc' },
    { id: 'b_db', name: 'Database Tier', boundary_type: 'datastore' },
  ];

  assert.equal(inferBoundaryId('external_entity', boundaries), 'b_net');
  assert.equal(inferBoundaryId('gateway', boundaries), 'b_vpc');
  assert.equal(inferBoundaryId('process', boundaries), 'b_vpc');
  assert.equal(inferBoundaryId('datastore', boundaries), 'b_db');
  assert.equal(inferBoundaryId('unknown', boundaries), undefined);
});

test('layoutThreatStudioGraph arranges empty boundaries in tiered swimlanes', async () => {
  const boundaryNodes = [
    {
      id: 'boundary-3',
      type: 'boundaryGroup',
      data: { id: '3', name: 'Data Tier', boundary_type: 'datastore' },
    },
    {
      id: 'boundary-1',
      type: 'boundaryGroup',
      data: { id: '1', name: 'Public Internet', boundary_type: 'internet' },
    },
    {
      id: 'boundary-2',
      type: 'boundaryGroup',
      data: { id: '2', name: 'VPC / App Tier', boundary_type: 'vpc' },
    },
  ];

  const result = await layoutThreatStudioGraph(boundaryNodes, []);
  assert.equal(result.updatedNodes.length, 3);

  // Must be sorted in order: Internet -> VPC -> Data Tier
  const n1 = result.updatedNodes[0];
  const n2 = result.updatedNodes[1];
  const n3 = result.updatedNodes[2];

  assert.equal(n1.data.name, 'Public Internet');
  assert.equal(n2.data.name, 'VPC / App Tier');
  assert.equal(n3.data.name, 'Data Tier');

  // Verify non-overlapping X coordinates
  assert.ok(n1.position.x < n2.position.x, 'Internet must be to the left of VPC');
  assert.ok(n2.position.x < n3.position.x, 'VPC must be to the left of Data Tier');
});

test('layoutThreatStudioGraph executes compound hierarchy with components inside boundaries', async () => {
  const boundaries = [
    { id: 'b_net', name: 'Public Internet', boundary_type: 'internet' },
    { id: 'b_vpc', name: 'VPC / App Tier', boundary_type: 'vpc' },
    { id: 'b_db', name: 'Data Tier', boundary_type: 'datastore' },
  ];

  const nodes = [
    {
      id: 'boundary-b_net',
      type: 'boundaryGroup',
      data: { id: 'b_net', name: 'Public Internet', boundary_type: 'internet' },
    },
    {
      id: 'boundary-b_vpc',
      type: 'boundaryGroup',
      data: { id: 'b_vpc', name: 'VPC / App Tier', boundary_type: 'vpc' },
    },
    {
      id: 'boundary-b_db',
      type: 'boundaryGroup',
      data: { id: 'b_db', name: 'Data Tier', boundary_type: 'datastore' },
    },
    {
      id: 'comp_client',
      type: 'external_entity',
      data: { name: 'Web Client', boundary_id: 'b_net' },
    },
    {
      id: 'comp_gw',
      type: 'gateway',
      data: { name: 'API Gateway', boundary_id: 'b_vpc' },
    },
    {
      id: 'comp_app',
      type: 'process',
      data: { name: 'App Server', boundary_id: 'b_vpc' },
    },
    {
      id: 'comp_db',
      type: 'datastore',
      data: { name: 'Postgres DB', boundary_id: 'b_db' },
    },
  ];

  const edges = [
    { id: 'e1', source: 'comp_client', target: 'comp_gw' },
    { id: 'e2', source: 'comp_gw', target: 'comp_app' },
    { id: 'e3', source: 'comp_app', target: 'comp_db' },
  ];

  const result = await layoutThreatStudioGraph(nodes, edges, boundaries);
  assert.equal(result.updatedNodes.length, 7);

  const bNet = result.updatedNodes.find((n) => n.id === 'boundary-b_net');
  const bVpc = result.updatedNodes.find((n) => n.id === 'boundary-b_vpc');
  const bDb = result.updatedNodes.find((n) => n.id === 'boundary-b_db');

  const cClient = result.updatedNodes.find((n) => n.id === 'comp_client');
  const cGw = result.updatedNodes.find((n) => n.id === 'comp_gw');
  const cApp = result.updatedNodes.find((n) => n.id === 'comp_app');
  const cDb = result.updatedNodes.find((n) => n.id === 'comp_db');

  // Verify boundaries are ordered left to right along data flows
  assert.ok(bNet.position.x < bVpc.position.x, 'Internet boundary must be to the left of VPC');
  assert.ok(bVpc.position.x < bDb.position.x, 'VPC boundary must be to the left of DB');

  // Verify child nodes are strictly positioned INSIDE their boundary boxes
  assert.ok(
    cClient.position.x >= bNet.position.x &&
      cClient.position.x < bNet.position.x + bNet.data.bounds.width,
    'Client must be inside Internet boundary'
  );

  assert.ok(
    cGw.position.x >= bVpc.position.x &&
      cGw.position.x < bVpc.position.x + bVpc.data.bounds.width,
    'Gateway must be inside VPC boundary'
  );

  assert.ok(
    cApp.position.x >= bVpc.position.x &&
      cApp.position.x < bVpc.position.x + bVpc.data.bounds.width,
    'App Server must be inside VPC boundary'
  );

  assert.ok(
    cDb.position.x >= bDb.position.x &&
      cDb.position.x < bDb.position.x + bDb.data.bounds.width,
    'Postgres DB must be inside Data Tier boundary'
  );
});
