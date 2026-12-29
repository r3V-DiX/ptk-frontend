import test from 'node:test';
import assert from 'node:assert/strict';

import { surfaceEventsFromPayload } from '../features/ai-pentest/utils/surface-source.ts';
import { EMPTY_CRAWL, applyCrawlSnapshot, crawlView } from '../features/ai-pentest/utils/crawl-map.ts';
import { describeCrawlNode } from '../features/ai-pentest/components/v2/crawl/crawl-labels.ts';

test('surface map carries allowed_methods from 405 Allow header into CrawlInspector', () => {
  const hostEvents = surfaceEventsFromPayload({
    event: 'agent_surface',
    data: { seq: 1, kind: 'host', action: 'added', host: 'labs.example.com', host_kind: 'target' },
  });
  const epEvents = surfaceEventsFromPayload({
    event: 'agent_surface',
    data: {
      seq: 2,
      kind: 'endpoint',
      action: 'added',
      key: 'GET:/api/auth/login',
      method: 'GET',
      path: '/api/auth/login',
      host: 'labs.example.com',
      response_status_codes: [405],
      allowed_methods: ['OPTIONS', 'POST'],
    },
  });

  const state = applyCrawlSnapshot(EMPTY_CRAWL, [...hostEvents, ...epEvents]);
  const view = crawlView(state);
  const desc = describeCrawlNode(view, 'ep:GET:/api/auth/login', 'labs.example.com');

  const allowedRow = desc.rows.find(([label]) => label === 'Allowed methods');
  assert.deepEqual(allowedRow, ['Allowed methods', 'OPTIONS, POST']);
});
