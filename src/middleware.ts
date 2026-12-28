import { NextResponse, type NextRequest } from 'next/server';
import { isPublicPath } from '@/lib/public-paths';
import { SESSION_COOKIE } from '@/lib/session-cookie';

export function middleware(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname) || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL('/entrar', request.url));
}

export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
