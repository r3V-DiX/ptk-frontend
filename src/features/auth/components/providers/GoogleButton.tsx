'use client';
// src/features/auth/components/providers/GoogleButton.tsx
// Google OAuth button (Task 6). Mark: lucide has no Google "G" brand
// mark, so the neutral Globe stands in — the repo rule is lucide-react
// icons only, and provider branding colors are out of scope this part.

import { Globe } from 'lucide-react';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type GoogleButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function GoogleButton(props: GoogleButtonProps) {
  return <ProviderButton icon={Globe} label="Continue with Google" {...props} />;
}

export default GoogleButton;
