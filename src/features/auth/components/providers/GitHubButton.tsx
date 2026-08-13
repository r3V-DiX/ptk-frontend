'use client';
// src/features/auth/components/providers/GitHubButton.tsx
// GitHub OAuth button (Task 6). Mark: lucide ships a first-party Github
// mark. No branding colors — same neutral token language as every other
// provider.

import { Github } from 'lucide-react';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type GitHubButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function GitHubButton(props: GitHubButtonProps) {
  return <ProviderButton icon={Github} label="Continue with GitHub" {...props} />;
}

export default GitHubButton;
