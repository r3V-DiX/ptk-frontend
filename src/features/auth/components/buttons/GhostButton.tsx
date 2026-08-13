'use client';
// src/features/auth/components/buttons/GhostButton.tsx
// Ghost preset — the quiet, borderless button (links, secondary actions
// inside dense rows). Thin variant-pinned wrapper over Button.

import { Button, type ButtonProps } from './Button';

export function GhostButton(props: ButtonProps) {
  return <Button variant="ghost" {...props} />;
}

export default GhostButton;
