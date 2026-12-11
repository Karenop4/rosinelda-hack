import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { ConfiguracionForm } from '@/components/panel/configuracion-form';

export default async function ConfiguracionPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') redirect('/panel');

  return <ConfiguracionForm />;
}
