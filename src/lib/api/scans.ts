// src/lib/api/scans.ts

import { ptkClient } from '@/lib/api/client';

export async function toggleFindingExclusion(
    findingId: string,
    excluded:  boolean,
): Promise<void> {
    await ptkClient.patch(`/api/v1/findings/${findingId}/exclude`, { excluded });
}
