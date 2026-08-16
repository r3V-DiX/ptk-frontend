import { redirect } from 'next/navigation';

export default function AdminPrivacyRedirect() {
  redirect('/admin/audit-logs');
}
