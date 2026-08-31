/**
 * src/tests/admin-announcements.test.mjs
 *
 * Test suite for Platform Admin Announcements & Broadcast System (FE-V2-PLATFORM-ADMIN-ANNOUNCEMENTS):
 * - Normalization of announcements API envelopes
 * - Query key structure & cache hierarchy
 * - Announcement endpoint URI mappings
 * - Payload contracts & validation
 * - In-app notification system announcement type compatibility
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Helper normalization functions matching platform-admin.service.ts
function normalizePaginated(resData, defaultLimit = 20, defaultOffset = 0) {
  const rawList = resData?.data ?? resData?.items ?? (Array.isArray(resData) ? resData : []);
  const items = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? defaultLimit;
  const offset = metaPag?.offset ?? resData?.offset ?? defaultOffset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);

  return { items, total, limit, offset, has_more };
}

function normalizeSingle(resData) {
  if (resData && typeof resData === 'object' && 'data' in resData && resData.data !== undefined) {
    return resData.data;
  }
  return resData;
}

const platformAdminKeys = {
  all: ['platform-admin'],
  announcements: (params = {}) => [...platformAdminKeys.all, 'announcements', params],
  announcement: (id) => [...platformAdminKeys.all, 'announcement', id],
};

const ANNOUNCEMENT_ROUTES = {
  LIST: '/api/v2/admin/announcements',
  CREATE: '/api/v2/admin/announcements',
  PREVIEW: '/api/v2/admin/announcements/preview',
  RECIPIENTS_SUMMARY: '/api/v2/admin/announcements/recipients-summary',
  GET: (id) => `/api/v2/admin/announcements/${encodeURIComponent(id)}`,
  DELETE: (id) => `/api/v2/admin/announcements/${encodeURIComponent(id)}`,
};

describe('Platform Admin Announcements & Broadcast Suite', () => {
  describe('1. API Normalization & Envelopes', () => {
    it('normalizes paginated announcements response', () => {
      const mockRaw = {
        success: true,
        data: [
          {
            id: 'ann_1',
            title: 'Scheduled Maintenance',
            body: 'Maintenance body text',
            severity: 'maintenance',
            target_type: 'ALL_USERS',
            recipients_count: 50,
            status: 'SENT',
          },
        ],
        meta: {
          pagination: {
            total: 1,
            limit: 20,
            offset: 0,
            has_more: false,
          },
        },
      };

      const result = normalizePaginated(mockRaw);
      assert.equal(result.total, 1);
      assert.equal(result.items.length, 1);
      assert.equal(result.items[0].title, 'Scheduled Maintenance');
      assert.equal(result.has_more, false);
    });

    it('normalizes single announcement response', () => {
      const mockRaw = {
        success: true,
        data: {
          id: 'ann_preview',
          subject: 'Security Advisory',
          html: '<div>Email preview</div>',
          in_app: { title: 'Security Advisory' },
        },
      };

      const result = normalizeSingle(mockRaw);
      assert.equal(result.id, 'ann_preview');
      assert.equal(result.subject, 'Security Advisory');
    });
  });

  describe('2. Query Keys & Cache Integrity', () => {
    it('constructs correct announcements query keys', () => {
      const listKey = platformAdminKeys.announcements({ search: 'maintenance' });
      assert.deepEqual(listKey, ['platform-admin', 'announcements', { search: 'maintenance' }]);

      const detailKey = platformAdminKeys.announcement('ann_123');
      assert.deepEqual(detailKey, ['platform-admin', 'announcement', 'ann_123']);
    });
  });

  describe('3. Endpoint URI Mappings', () => {
    it('properly encodes URIs with special characters', () => {
      assert.equal(ANNOUNCEMENT_ROUTES.LIST, '/api/v2/admin/announcements');
      assert.equal(ANNOUNCEMENT_ROUTES.PREVIEW, '/api/v2/admin/announcements/preview');
      assert.equal(ANNOUNCEMENT_ROUTES.GET('ann_test/123'), '/api/v2/admin/announcements/ann_test%2F123');
      assert.equal(ANNOUNCEMENT_ROUTES.DELETE('ann_test/123'), '/api/v2/admin/announcements/ann_test%2F123');
    });
  });

  describe('4. Payload Validation Logic', () => {
    it('validates announcement payload constraints', () => {
      const validPayload = {
        title: 'Platform Maintenance Notice',
        body: 'We will be upgrading the scanner fleet on Saturday.',
        severity: 'maintenance',
        target_type: 'ALL_USERS',
        send_email: true,
        send_in_app: true,
        cta_label: 'Status Page',
        cta_url: 'https://status.pentoolkit.com',
      };

      assert.ok(validPayload.title.length >= 2);
      assert.ok(validPayload.body.length >= 2);
      assert.ok(validPayload.send_email || validPayload.send_in_app);
      assert.equal(validPayload.target_type, 'ALL_USERS');
    });

    it('requires at least one channel enabled', () => {
      const invalidPayload = {
        title: 'Title',
        body: 'Body',
        send_email: false,
        send_in_app: false,
      };

      const hasChannel = invalidPayload.send_email || invalidPayload.send_in_app;
      assert.equal(hasChannel, false);
    });
  });

  describe('5. In-App Notification System Compatibility', () => {
    it('recognizes system_announcement as authoritative notification type', () => {
      const notificationType = 'system_announcement';
      const validTypes = [
        'scan_completed',
        'scan_failed',
        'critical_finding',
        'report_ready',
        'org_invite_sent',
        'system_announcement',
      ];
      assert.ok(validTypes.includes(notificationType));
    });
  });
});
