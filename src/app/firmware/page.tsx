import { redirect } from 'next/navigation';

export default function FirmwareRootPage() {
  redirect('/firmware/dashboard');
}
