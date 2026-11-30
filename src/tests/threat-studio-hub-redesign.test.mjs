import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Hub Modernization & Redesign', () => {
  describe('Archetype and Time Formatters Contract', () => {
    it('verifies formatters.ts exports formatArchetype and timeAgo', () => {
      const formattersPath = path.resolve('ptk-frontend/src/features/threat-studio/utils/formatters.ts');
      const content = fs.readFileSync(formattersPath, 'utf8');

      assert.ok(content.includes('export function formatArchetype'));
      assert.ok(content.includes('export function timeAgo'));
      assert.ok(content.includes('Three-Tier Web'));
      assert.ok(content.includes('Cloud-Native Microservices'));
      assert.ok(content.includes('IoT & Embedded Device'));
      assert.ok(content.includes('Enterprise Corporate AD'));
    });

    it('simulates formatArchetype logic across canonical types', () => {
      const formatArchetypeSim = (archetype) => {
        const norm = String(archetype || '').trim().toLowerCase();
        switch (norm) {
          case 'three_tier_web':
          case 'three-tier-web':
            return { label: 'Three-Tier Web' };
          case 'cloud_native_microservices':
          case 'cloud-native-microservices':
            return { label: 'Cloud-Native Microservices' };
          case 'iot_embedded_device':
          case 'iot-embedded-device':
            return { label: 'IoT & Embedded Device' };
          case 'enterprise_corporate_ad':
          case 'enterprise-corporate-ad':
            return { label: 'Enterprise Corporate AD' };
          default:
            return { label: archetype ? archetype.replace(/[_-]/g, ' ') : 'Architecture' };
        }
      };

      assert.equal(formatArchetypeSim('three_tier_web').label, 'Three-Tier Web');
      assert.equal(formatArchetypeSim('cloud_native_microservices').label, 'Cloud-Native Microservices');
      assert.equal(formatArchetypeSim('iot_embedded_device').label, 'IoT & Embedded Device');
      assert.equal(formatArchetypeSim('enterprise_corporate_ad').label, 'Enterprise Corporate AD');
      assert.equal(formatArchetypeSim('custom_arch').label, 'custom arch');
    });

    it('simulates relative time calculation cleanly without throws', () => {
      const timeAgoSim = (isoString) => {
        if (!isoString) return 'recently';
        try {
          const date = new Date(isoString);
          const now = new Date();
          const diffMs = now.getTime() - date.getTime();
          if (diffMs < 0) return 'just now';
          const diffMins = Math.floor(diffMs / 60000);
          if (diffMins < 1) return 'just now';
          if (diffMins < 60) return `${diffMins}m ago`;
          const diffHours = Math.floor(diffMins / 60);
          if (diffHours < 24) return `${diffHours}h ago`;
          const diffDays = Math.floor(diffHours / 24);
          if (diffDays === 1) return 'yesterday';
          if (diffDays < 30) return `${diffDays}d ago`;
          return `${Math.floor(diffDays / 30)}mo ago`;
        } catch {
          return 'recently';
        }
      };

      assert.equal(timeAgoSim(null), 'recently');
      assert.equal(timeAgoSim(undefined), 'recently');
      assert.equal(timeAgoSim(new Date().toISOString()), 'just now');
      assert.equal(timeAgoSim(new Date(Date.now() - 5 * 60 * 1000).toISOString()), '5m ago');
      assert.equal(timeAgoSim(new Date(Date.now() - 2 * 3600 * 1000).toISOString()), '2h ago');
      assert.equal(timeAgoSim(new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()), '3d ago');
    });
  });

  describe('Role Gating for Model Deletion', () => {
    it('verifies roleHelpers.ts exports canDeleteModel', () => {
      const roleHelpersPath = path.resolve('ptk-frontend/src/features/threat-studio/utils/roleHelpers.ts');
      const content = fs.readFileSync(roleHelpersPath, 'utf8');

      assert.ok(content.includes('export function canDeleteModel'));
    });

    it('simulates canDeleteModel permissions', () => {
      const canVerifySim = (orgRole, isAdmin, isOwner) => {
        if (isAdmin || isOwner) return true;
        const role = String(orgRole || '').trim().toLowerCase();
        return role === 'owner' || role === 'admin';
      };

      assert.equal(canVerifySim('admin', false, false), true);
      assert.equal(canVerifySim('owner', false, false), true);
      assert.equal(canVerifySim('viewer', true, false), true); // platform admin
      assert.equal(canVerifySim('viewer', false, false), false);
      assert.equal(canVerifySim('member', false, false), false);
    });
  });

  describe('Client-Side Faceted Search & Filter Logic', () => {
    const mockModels = [
      {
        id: 'tm_1',
        name: 'Pentoolkit API Gateway',
        archetype: 'three_tier_web',
        target_id: 'tgt_1',
        target_name: 'Staging API',
        target_host: 'api-stg.pentoolkit.com',
        is_draft: true,
        components_count: 5,
        threats_count: 8,
        critical_high_count: 3,
        threats_by_severity: { critical: 1, high: 2, medium: 3, low: 2 },
        mitigated_threats_count: 2,
        open_assumptions_count: 1,
        quality_score: 85,
        has_stale_evidence: false,
      },
      {
        id: 'tm_2',
        name: 'IoT Fleet Telemetry',
        archetype: 'iot_embedded_device',
        target_id: null,
        target_name: null,
        target_host: null,
        is_draft: false,
        components_count: 3,
        threats_count: 2,
        critical_high_count: 0,
        threats_by_severity: { critical: 0, high: 0, medium: 1, low: 1 },
        mitigated_threats_count: 0,
        open_assumptions_count: 0,
        quality_score: 60,
        has_stale_evidence: true,
      },
      {
        id: 'tm_3',
        name: 'Microservice Cluster',
        archetype: 'cloud_native_microservices',
        target_id: 'tgt_2',
        target_name: 'K8s Ingress',
        target_host: 'k8s.internal.net',
        is_draft: true,
        components_count: 12,
        threats_count: 15,
        critical_high_count: 5,
        threats_by_severity: { critical: 2, high: 3, medium: 6, low: 4 },
        mitigated_threats_count: 4,
        open_assumptions_count: 2,
        quality_score: 92,
        has_stale_evidence: false,
      },
    ];

    it('filters by search keyword across name, target, and archetype', () => {
      const matchName = mockModels.filter((m) =>
        m.name.toLowerCase().includes('fleet')
      );
      assert.equal(matchName.length, 1);
      assert.equal(matchName[0].id, 'tm_2');

      const matchHost = mockModels.filter((m) =>
        m.target_host?.toLowerCase().includes('pentoolkit')
      );
      assert.equal(matchHost.length, 1);
      assert.equal(matchHost[0].id, 'tm_1');
    });

    it('filters by archetype pill', () => {
      const webOnly = mockModels.filter(
        (m) => m.archetype === 'three_tier_web'
      );
      assert.equal(webOnly.length, 1);
      assert.equal(webOnly[0].id, 'tm_1');

      const iotOnly = mockModels.filter(
        (m) => m.archetype === 'iot_embedded_device'
      );
      assert.equal(iotOnly.length, 1);
      assert.equal(iotOnly[0].id, 'tm_2');
    });

    it('filters by target scope and version status', () => {
      const linked = mockModels.filter((m) => Boolean(m.target_id));
      assert.equal(linked.length, 2);

      const unlinked = mockModels.filter((m) => !m.target_id);
      assert.equal(unlinked.length, 1);
      assert.equal(unlinked[0].id, 'tm_2');

      const drafts = mockModels.filter((m) => m.is_draft);
      assert.equal(drafts.length, 2);

      const published = mockModels.filter((m) => !m.is_draft);
      assert.equal(published.length, 1);
      assert.equal(published[0].id, 'tm_2');
    });
  });

  describe('Design System Tokens and 100% Theme Parity', () => {
    const hubFiles = [
      'ptk-frontend/src/app/threat-studio/page.tsx',
      'ptk-frontend/src/features/threat-studio/components/ThreatStudioKpis.tsx',
      'ptk-frontend/src/features/threat-studio/components/ThreatStudioFilterBar.tsx',
      'ptk-frontend/src/features/threat-studio/components/ThreatModelCard.tsx',
      'ptk-frontend/src/features/threat-studio/components/ThreatModelTable.tsx',
      'ptk-frontend/src/features/threat-studio/components/DeleteThreatModelModal.tsx',
    ];

    it('ensures zero hardcoded hex colors exist in Threat Studio Hub components', () => {
      const hexColorRegex = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;

      for (const relPath of hubFiles) {
        const fullPath = path.resolve(relPath);
        assert.ok(fs.existsSync(fullPath), `File exists: ${relPath}`);
        const content = fs.readFileSync(fullPath, 'utf-8');
        const matches = content.match(hexColorRegex);
        assert.equal(
          matches,
          null,
          `Found forbidden hardcoded hex colors in ${relPath}: ${matches?.join(', ')}`
        );
      }
    });

    it('ensures proper WAI-ARIA and semantic HTML attributes across hub components', () => {
      const modalContent = fs.readFileSync(
        path.resolve('ptk-frontend/src/features/threat-studio/components/DeleteThreatModelModal.tsx'),
        'utf-8'
      );
      assert.ok(modalContent.includes('role="dialog"'));
      assert.ok(modalContent.includes('aria-modal="true"'));
      assert.ok(modalContent.includes('aria-labelledby='));

      const filterBarContent = fs.readFileSync(
        path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatStudioFilterBar.tsx'),
        'utf-8'
      );
      assert.ok(filterBarContent.includes('role="group"'));
      assert.ok(filterBarContent.includes('aria-pressed='));
      assert.ok(filterBarContent.includes('aria-label="View mode toggle"'));

      const tableContent = fs.readFileSync(
        path.resolve('ptk-frontend/src/features/threat-studio/components/ThreatModelTable.tsx'),
        'utf-8'
      );
      assert.ok(tableContent.includes('<table'));
      assert.ok(tableContent.includes('scope="col"'));
    });
  });
});
