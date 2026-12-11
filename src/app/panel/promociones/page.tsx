import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { PromocionesManager } from '@/components/panel/promociones-manager';

export default async function PromocionesPanelPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') redirect('/panel');

  return <PromocionesManager />;
}
