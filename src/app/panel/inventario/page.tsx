import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { InventarioManager } from '@/components/panel/inventario-manager';

export default async function InventarioPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return <InventarioManager isAdmin={user.rol === 'admin'} />;
}
