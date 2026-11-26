// src/features/targets/services/targets.ownership-history.ts
// Challenge history service — kept separate to avoid adding to the 411-line targets.service.ts.

import { ptkClient } from '@/lib/api/client';

export interface ChallengeHistoryItem {
  id: string;
  challenge_type: string;
  status: string;
  attempts: number;
  max_attempts: number;
  created_at: string | null;
  expires_at: string | null;
  verified_at: string | null;
  created_by: string | null;
  verified_by: string | null;
}

export async function listOwnershipChallenges(targetId: string): Promise<ChallengeHistoryItem[]> {
  const res = await ptkClient.get(`/api/v2/targets/${targetId}/challenges`);
  const payload = res.data?.data ?? res.data;
  return Array.isArray(payload) ? payload : [];
}
