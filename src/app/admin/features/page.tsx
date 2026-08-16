import { redirect } from 'next/navigation';

export default function AdminFeaturesRedirect() {
  redirect('/admin/plans');
}
