'use client';
// src/features/auth/components/providers/MicrosoftButton.tsx
// Microsoft OAuth button (Task 6). Mark: lucide has no Windows/Microsoft
// brand mark; Grid2x2 (four squares) evokes the Windows logo while
// staying a neutral lucide icon. No branding colors.

import { Grid2x2 } from 'lucide-react';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type MicrosoftButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function MicrosoftButton(props: MicrosoftButtonProps) {
  return <ProviderButton icon={Grid2x2} label="Continue with Microsoft" {...props} />;
}

export default MicrosoftButton;
