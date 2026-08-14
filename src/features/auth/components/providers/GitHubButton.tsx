import { GitHubLogo } from './BrandLogos';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type GitHubButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function GitHubButton(props: GitHubButtonProps) {
  return <ProviderButton icon={<GitHubLogo size={18} />} label="Continue with GitHub" {...props} />;
}

export default GitHubButton;
