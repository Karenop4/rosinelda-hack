import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { CatalogoManager } from '@/components/panel/catalogo-manager';

export default async function CatalogoPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') {
    redirect('/panel');
  }

  return <CatalogoManager />;
}
