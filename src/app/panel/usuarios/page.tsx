import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { UsuariosManager } from '@/components/panel/usuarios-manager';

export const dynamic = 'force-dynamic';

export default async function UsuariosPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') redirect('/panel');

  return <UsuariosManager currentUserId={user.userId} />;
}
