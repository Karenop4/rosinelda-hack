import { redirect } from 'next/navigation';
import { getSessionUser } from '@/server/auth/guard';
import { PosTerminal } from '@/components/pos/pos-terminal';

export default async function PosPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return <PosTerminal />;
}
