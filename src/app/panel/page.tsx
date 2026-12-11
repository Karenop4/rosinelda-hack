import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { DashboardView } from '@/components/panel/dashboard-view';

export default async function PanelHomePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return <DashboardView userName={user.nombre} />;
}
