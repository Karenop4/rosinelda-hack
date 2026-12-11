import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { FacturasList } from '@/components/panel/facturas-list';

export default async function FacturasPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return <FacturasList />;
}
