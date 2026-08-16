import { redirect } from 'next/navigation';

export default function AdminSystemLogsRedirect() {
  redirect('/admin/audit-logs');
}
