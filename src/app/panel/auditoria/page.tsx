import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { AuditoriaView } from '@/components/panel/auditoria-view';

export const dynamic = 'force-dynamic';

export default async function AuditoriaPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') redirect('/panel');

  return <AuditoriaView />;
}
