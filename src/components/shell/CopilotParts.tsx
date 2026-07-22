'use client';

// ─── CopilotParts — barrel re-export ─────────────────────────────────────────
// All sub-components have been split into focused files.
// This file re-exports everything so existing imports keep working.

export { CopilotAvatar } from './CopilotHeader';

export { UserMessage, AIMessage, InsightCard, SuggestedActions } from './CopilotMessages';

export { ThinkingSequence, ErrorMessage, NoDataMessage } from './CopilotStates';

export { CopilotInput } from './CopilotInput';

export type { AttentionItem, BriefingData, Message, SuggestedAction } from './copilot-types';

export { scoreLabel, scoreColor, sevColor, sevBg } from './copilot-types';

// Re-export CopilotHeader for convenience
export { CopilotHeader } from './CopilotHeader';
