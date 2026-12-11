import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { FacturaDetailView } from '@/components/panel/factura-detail';

export default async function FacturaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  const { id } = await params;

  return <FacturaDetailView facturaId={Number(id)} isAdmin={user.rol === 'admin'} />;
}
