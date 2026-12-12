import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/server/auth/session';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Defensa CSRF adicional: verificar Origin vs Host en métodos mutantes de /api/*
  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(request.method)) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json(
            { error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud no permitido.' } },
            { status: 403 },
          );
        }
      } catch {
        return NextResponse.json(
          { error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud inválido.' } },
          { status: 403 },
        );
      }
    }
  }

  if (pathname.startsWith('/panel')) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const session = await verifySessionToken(token);
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/panel/:path*', '/api/:path*'],
};
