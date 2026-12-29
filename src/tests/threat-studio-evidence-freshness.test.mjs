import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Evidence Freshness, Confidence Decay & Revalidation Lifecycle (Gap 3)', () => {
  const rootDir = process.cwd();

  it('verifies FreshnessSummary and RevalidateResponse types in threatStudio.ts', () => {
    const typesPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/types/threatStudio.ts');
    const content = fs.readFileSync(typesPath, 'utf8');

    assert.ok(content.includes('export interface FreshnessSummary'), 'threatStudio.ts must export FreshnessSummary interface');
    assert.ok(content.includes('fresh_count: number'), 'FreshnessSummary must declare fresh_count');
    assert.ok(content.includes('stale_count: number'), 'FreshnessSummary must declare stale_count');
    assert.ok(content.includes('expired_count: number'), 'FreshnessSummary must declare expired_count');
    assert.ok(content.includes('has_stale_or_expired: boolean'), 'FreshnessSummary must declare has_stale_or_expired');

    assert.ok(content.includes('export interface RevalidateResponse'), 'threatStudio.ts must export RevalidateResponse interface');
    assert.ok(content.includes('revalidated_count: number'), 'RevalidateResponse must declare revalidated_count');
    assert.ok(content.includes('dormant_count: number'), 'RevalidateResponse must declare dormant_count');
    assert.ok(content.includes('expires_at?: string | null'), 'EvidenceRecordItem must include expires_at');
  });

  it('verifies CanvasComponent declares freshness, effective confidence, and revalidation fields', () => {
    const canvasPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/ThreatCanvas.tsx');
    const content = fs.readFileSync(canvasPath, 'utf8');

    assert.ok(content.includes('base_confidence?: number;'), 'CanvasComponent must declare base_confidence');
    assert.ok(content.includes('effective_confidence?: number;'), 'CanvasComponent must declare effective_confidence');
    assert.ok(content.includes('freshness_status?:'), 'CanvasComponent must declare freshness_status');
    assert.ok(content.includes('evidence_age_days?: number | null;'), 'CanvasComponent must declare evidence_age_days');
    assert.ok(content.includes('last_revalidated_at?: string | null;'), 'CanvasComponent must declare last_revalidated_at');
    assert.ok(content.includes('latest_evidence_id?: string | null;'), 'CanvasComponent must declare latest_evidence_id');
    assert.ok(content.includes('is_dormant?: boolean;'), 'CanvasComponent must declare is_dormant');
  });

  it('verifies useRevalidateThreatModel mutation hook is implemented in useThreatModels.ts', () => {
    const hookPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/api/useThreatModels.ts');
    const content = fs.readFileSync(hookPath, 'utf8');

    assert.ok(content.includes('export function useRevalidateThreatModel'), 'useThreatModels.ts must export useRevalidateThreatModel');
    assert.ok(content.includes('/revalidate'), 'useRevalidateThreatModel must post to /revalidate endpoint');
    assert.ok(content.includes("queryKey: ['threat-model', modelId]"), 'useRevalidateThreatModel must invalidate threat-model query cache');
  });

  it('verifies ProcessNode and GatewayNode render freshness status and dormant badges', () => {
    const procPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/nodes/ProcessNode.tsx');
    const procContent = fs.readFileSync(procPath, 'utf8');

    assert.ok(procContent.includes('freshness === \'stale\''), 'ProcessNode must check for stale evidence');
    assert.ok(procContent.includes('freshness === \'expired\''), 'ProcessNode must check for expired evidence');
    assert.ok(procContent.includes('isDormant'), 'ProcessNode must check isDormant state');
    assert.ok(procContent.includes('Stale ·'), 'ProcessNode must render Stale badge with age');
    assert.ok(procContent.includes('Expired ·'), 'ProcessNode must render Expired badge with age');
    assert.ok(procContent.includes('Dormant'), 'ProcessNode must render Dormant badge');

    const gwPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/nodes/GatewayNode.tsx');
    const gwContent = fs.readFileSync(gwPath, 'utf8');
    assert.ok(gwContent.includes('freshness === \'stale\''), 'GatewayNode must check for stale evidence');
    assert.ok(gwContent.includes('freshness === \'expired\''), 'GatewayNode must check for expired evidence');
    assert.ok(gwContent.includes('Stale ·'), 'GatewayNode must render Stale badge');
    assert.ok(gwContent.includes('Expired ·'), 'GatewayNode must render Expired badge');
  });

  it('verifies RightPanel displays Freshness Pill, Decay Disclosure, and Revalidate action in Component Inspector', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
    const content = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf8')).join('\n');

    assert.ok(content.includes('freshnessStatus'), 'RightPanel must read freshnessStatus');
    assert.ok(content.includes('baseConfidence'), 'RightPanel must compute baseConfidence');
    assert.ok(content.includes('(Decayed)'), 'RightPanel must disclose decayed confidence when effective differs from base');
    assert.ok(content.includes('Fresh'), 'RightPanel must render Fresh badge');
    assert.ok(content.includes('Stale ('), 'RightPanel must render Stale badge with age');
    assert.ok(content.includes('Expired ('), 'RightPanel must render Expired badge with age');
    assert.ok(content.includes('onRevalidate'), 'RightPanelProps must accept onRevalidate callback');
    assert.ok(content.includes('Revalidate'), 'RightPanel must render Revalidate button');
  });

  it('verifies RightPanel displays freshness badges on Threat cards in STRIDE register', () => {
    const rightPanelPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
    const content = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf8')).join('\n');

    assert.ok(content.includes('t.freshness_status === \'expired\''), 'Threat card must check for expired threat evidence');
    assert.ok(procIncludes(content, 'Expired ·'), 'Threat card must render Expired threat evidence pill');
    assert.ok(procIncludes(content, 'Stale ·'), 'Threat card must render Stale threat evidence pill');
  });

  it('verifies StudioHeader renders Revalidate button with stale count indicator', () => {
    const headerPath = path.join(rootDir, 'ptk-frontend/src/features/threat-studio/components/StudioHeader.tsx');
    const content = fs.readFileSync(headerPath, 'utf8');

    assert.ok(content.includes('onRevalidate'), 'StudioHeaderProps must accept onRevalidate');
    assert.ok(content.includes('freshnessSummary'), 'StudioHeaderProps must accept freshnessSummary');
    assert.ok(content.includes('freshnessSummary?.has_stale_or_expired'), 'StudioHeader must check for stale or expired components');
    assert.ok(content.includes('Revalidate ('), 'StudioHeader must display stale count in button label');
  });

  it('verifies page.tsx wires useRevalidateThreatModel to StudioHeader and RightPanel', () => {
    const pagePath = path.join(rootDir, 'ptk-frontend/src/app/threat-studio/[id]/page.tsx');
    const content = fs.readFileSync(pagePath, 'utf8');

    assert.ok(content.includes('useRevalidateThreatModel(id)'), 'page.tsx must initialize useRevalidateThreatModel hook');
    assert.ok(content.includes('onRevalidate={() => revalidateMut.mutate()}'), 'page.tsx must pass onRevalidate to components');
    assert.ok(content.includes('freshnessSummary={data?.freshness_summary}'), 'page.tsx must pass freshnessSummary to StudioHeader');
  });

  it('verifies backend studio.py exposes POST /{model_id}/revalidate and freshness_summary', () => {
    const studioPath = path.join(rootDir, 'ptk-backend/app/api/v2/threat_models/studio.py');
    const content = fs.readFileSync(studioPath, 'utf8');

    assert.ok(content.includes('@router.post("/{model_id}/revalidate")'), 'studio.py must define revalidate endpoint');
    assert.ok(content.includes('compute_evidence_freshness'), 'studio.py must import and call compute_evidence_freshness');
    assert.ok(content.includes('"freshness_summary": freshness_summary'), 'studio.py must serialize freshness_summary');
    assert.ok(content.includes('"effective_confidence": c_fresh.effective_confidence'), 'studio.py must serialize effective_confidence');
    assert.ok(content.includes('"base_confidence": c.confidence'), 'studio.py must preserve base_confidence');
    assert.ok(content.includes('"freshness_status": c_fresh.freshness_status'), 'studio.py must serialize freshness_status');
  });
});

function procIncludes(content, substr) {
  return content.includes(substr);
}
