// src/features/auth/components/buttons/index.ts
// Auth buttons (Task 5) — one base primitive (Button) + variant presets
// + the shared provider button base. The three provider-specific buttons
// live in ../providers.

export { Button } from './Button';
export type { ButtonProps, AuthButtonVariant, AuthButtonSize } from './Button';

export { PrimaryButton } from './PrimaryButton';
export { SecondaryButton } from './SecondaryButton';
export { GhostButton } from './GhostButton';
export { LoadingButton } from './LoadingButton';
export type { LoadingButtonProps } from './LoadingButton';

export { ProviderButton } from './ProviderButton';
export type { ProviderButtonProps } from './ProviderButton';
