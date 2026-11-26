'use client';
// Hook for the asset intelligence profile (FE-V2-TARGETS-1).
// Implementation lives in AssetIntelligenceContext so one fetch can be shared by
// every Target Details tab; this module keeps the original import path working.

export { useAssetIntelligence } from './AssetIntelligenceContext';
