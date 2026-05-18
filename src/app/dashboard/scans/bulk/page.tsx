// Redirect /dashboard/scans/bulk → /dashboard/bulk-scans
import { redirect } from 'next/navigation';
export default function BulkRedirect() {
  redirect('/dashboard/bulk-scans');
}
