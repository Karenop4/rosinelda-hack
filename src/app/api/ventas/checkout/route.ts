import { NextResponse } from 'next/server';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { ejecutarCheckout } from '@/server/modules/ventas/ventas.service';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const result = await ejecutarCheckout(body, user.userId);

    return NextResponse.json(result, { status: result.idempotent ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
