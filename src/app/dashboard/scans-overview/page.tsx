import { redirect } from 'next/navigation';

// Retired landing page: kept so old bookmarks land on the default child.
export default function ScansOverviewRedirect() {
  redirect('/dashboard/scans');
}
