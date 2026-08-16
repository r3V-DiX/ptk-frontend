import { redirect } from 'next/navigation';

export default function AdminScheduledScansRedirect() {
  redirect('/admin/tools');
}
