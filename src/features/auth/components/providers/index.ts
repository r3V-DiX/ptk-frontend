// src/features/auth/components/providers/index.ts
// Provider-specific OAuth buttons (Task 6) — thin presets over the
// shared ProviderButton base (../buttons). Each supplies only the mark
// and the label; every provider shares the same neutral visual language.

export { GoogleButton } from './GoogleButton';
export type { GoogleButtonProps } from './GoogleButton';

export { MicrosoftButton } from './MicrosoftButton';
export type { MicrosoftButtonProps } from './MicrosoftButton';

export { GitHubButton } from './GitHubButton';
export type { GitHubButtonProps } from './GitHubButton';
