import { MicrosoftLogo } from './BrandLogos';
import { ProviderButton, type ProviderButtonProps } from '../buttons/ProviderButton';

export type MicrosoftButtonProps = Omit<ProviderButtonProps, 'icon' | 'label'>;

export function MicrosoftButton(props: MicrosoftButtonProps) {
  return <ProviderButton icon={<MicrosoftLogo size={18} />} label="Continue with Microsoft" {...props} />;
}

export default MicrosoftButton;
