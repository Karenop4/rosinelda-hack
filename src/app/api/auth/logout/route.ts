import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/server/auth/session';
import { handleApiError } from '@/server/lib/errors';

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
