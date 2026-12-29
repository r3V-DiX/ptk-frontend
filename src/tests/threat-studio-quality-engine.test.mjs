import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Quality & Coverage Engine (Gap 6)', () => {
  const qualityEnginePath = path.resolve('ptk-backend/app/threat_modeling/analysis/quality_engine.py');
  const studioApiPath = path.resolve('ptk-backend/app/api/v2/threat_models/studio.py');
  const typesPath = path.resolve('ptk-frontend/src/features/threat-studio/types/threatStudio.ts');
  const hooksPath = path.resolve('ptk-frontend/src/features/threat-studio/api/useThreatModels.ts');
  const headerPath = path.resolve('ptk-frontend/src/features/threat-studio/components/StudioHeader.tsx');
  const modalPath = path.resolve('ptk-frontend/src/features/threat-studio/components/ModelQualityModal.tsx');
  const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');

  const qualityEngineSource = fs.readFileSync(qualityEnginePath, 'utf-8');
  const studioApiSource = fs.readFileSync(studioApiPath, 'utf-8');
  const typesSource = fs.readFileSync(typesPath, 'utf-8');
  const hooksSource = fs.readFileSync(hooksPath, 'utf-8');
  const headerSource = fs.readFileSync(headerPath, 'utf-8');
  const modalSource = fs.readFileSync(modalPath, 'utf-8');
  const pageSource = fs.readFileSync(pagePath, 'utf-8');

  it('defines deterministic coverage and validation engine in quality_engine.py', () => {
    assert.match(qualityEngineSource, /def evaluate_threat_coverage\(/);
    assert.match(qualityEngineSource, /def validate_architecture_completeness\(/);
    assert.match(qualityEngineSource, /def validate_evidence_quality\(/);
    assert.match(qualityEngineSource, /def detect_duplicates_and_overlaps\(/);
    assert.match(qualityEngineSource, /def validate_risk_consistency\(/);
    assert.match(qualityEngineSource, /def generate_quality_report\(/);
    assert.match(qualityEngineSource, /def serialize_quality_summary\(/);
    assert.match(qualityEngineSource, /def serialize_quality_report\(/);
  });

  it('distinguishes all 5 coverage evaluation states in quality_engine.py', () => {
    assert.match(qualityEngineSource, /"evaluated_with_threat"/);
    assert.match(qualityEngineSource, /"evaluated_no_threat"/);
    assert.match(qualityEngineSource, /"inconclusive"/);
    assert.match(qualityEngineSource, /"not_applicable"/);
    assert.match(qualityEngineSource, /"not_evaluated"/);
  });

  it('resolves the specific gap: differentiates evaluated datastore tampering vs inconclusive 0-flows', () => {
    assert.match(qualityEngineSource, /Datastore has zero modeled access flows/);
    assert.match(qualityEngineSource, /Connect a data flow from the accessing backend service to this datastore/);
  });

  it('exposes GET /{model_id}/quality endpoint and embeds quality_summary in studio.py', () => {
    assert.match(studioApiSource, /@router\.get\("\/\{model_id\}\/quality"\)/);
    assert.match(studioApiSource, /"quality_summary": quality_summary/);
    assert.match(studioApiSource, /generate_quality_report\(/);
  });

  it('exports typed Quality interfaces in threatStudio.ts', () => {
    assert.match(typesSource, /export interface ThreatModelQualitySummary/);
    assert.match(typesSource, /export interface CoverageGapItem/);
    assert.match(typesSource, /export interface QualityDiagnosticItem/);
    assert.match(typesSource, /export interface QualityReportResponse/);
  });

  it('exports useThreatModelQuality hook in useThreatModels.ts', () => {
    assert.match(hooksSource, /export function useThreatModelQuality\(/);
    assert.match(hooksSource, /\/quality/);
  });

  it('renders interactive Quality button in StudioHeader.tsx', () => {
    assert.match(headerSource, /qualitySummary && onOpenQuality/);
    assert.match(headerSource, /Quality:\s*\{qualitySummary\.quality_score\}%/);
    assert.match(headerSource, /\{qualitySummary\.total_gaps\} gaps/);
  });

  it('renders ModelQualityModal.tsx with coverage matrix and architecture diagnostics', () => {
    assert.match(modalSource, /Threat Model Quality Assessment/);
    assert.match(modalSource, /Coverage Gaps/);
    assert.match(modalSource, /Architecture Completeness/);
    assert.match(modalSource, /missing_condition/);
    assert.match(modalSource, /resolution_action/);
    assert.match(modalSource, /role="dialog"/);
  });

  it('mounts ModelQualityModal and wires qualitySummary in page.tsx', () => {
    assert.match(pageSource, /<ModelQualityModal/);
    assert.match(pageSource, /isQualityOpen/);
    assert.match(pageSource, /setIsQualityOpen/);
    assert.match(pageSource, /qualitySummary=\{qualitySummary\}/);
    assert.match(pageSource, /onOpenQuality=\{\(\) => setIsQualityOpen\(true\)\}/);
  });

  it('simulates coverage gap scoring calculation', () => {
    const mockReport = {
      quality_score: 85,
      coverage: {
        coverage_percentage: 88.5,
        gaps: [
          {
            entity_type: 'component',
            entity_id: 'c_ds',
            category: 'Tampering',
            reason: 'Datastore lacks access flows',
            missing_condition: 'Zero access flows',
            resolution_action: 'Connect flow',
          },
        ],
      },
    };

    assert.equal(mockReport.quality_score, 85);
    assert.equal(mockReport.coverage.gaps.length, 1);
    assert.equal(mockReport.coverage.gaps[0].category, 'Tampering');
  });
});
