import { redirect } from 'next/navigation';
import { sql } from 'drizzle-orm';
import { getSessionUser } from '@/server/auth/guard';
import { db } from '@/server/db/client';
import { insumos } from '@/server/db/schema';
import { PanelSidebar } from '@/components/panel/sidebar';

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  let lowStockCount = 0;
  try {
    const [row] = await db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(insumos)
      .where(sql`${insumos.activo} = 1 AND ${insumos.stockActual} <= ${insumos.stockMinimo}`);
    lowStockCount = Number(row?.count ?? 0);
  } catch {
    lowStockCount = 0;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <PanelSidebar user={user} lowStockCount={lowStockCount} />
      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}
