import { redirect } from 'next/navigation';
import { isDatabaseConfigured } from '@/db';
import { getCurrentAdmin } from '@/server/auth';
import { AdminLoginForm } from '@/components/AdminLoginForm';

export default async function AdminEntryPage() {
  const admin = await getCurrentAdmin();
  if (admin && admin.mfaVerified) {
    redirect('/rstmc/dashboard');
  }
  return <AdminLoginForm dbConfigured={isDatabaseConfigured()} />;
}
