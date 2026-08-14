import { GoogleLogo } from './BrandLogos';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type GoogleButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function GoogleButton(props: GoogleButtonProps) {
  return <ProviderButton icon={<GoogleLogo size={18} />} label="Continue with Google" {...props} />;
}

export default GoogleButton;
