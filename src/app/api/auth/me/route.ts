import { NextResponse } from 'next/server';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
