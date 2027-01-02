// middleware.ts (di root project)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;
  const user = request.cookies.get('user')?.value;
  const hasSession = Boolean(token && user);
  const { pathname } = request.nextUrl;

  // Public routes yang tidak perlu authentication
  const publicRoutes = ['/login', '/signup', '/forgot-password', '/register-training'];
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

  // Jika user sudah login lengkap dan mengakses public route, redirect ke dashboard
  if (hasSession && isPublicRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Jika session tidak ada atau tidak lengkap dan mengakses protected route, redirect ke login
  if (!hasSession && !isPublicRoute && pathname !== '/') {
    const response = NextResponse.redirect(new URL('/login', request.url));
    if (token || user) {
      response.cookies.delete('access_token');
      response.cookies.delete('refresh_token');
      response.cookies.delete('user');
    }
    return response;
  }

  // Jika session tidak lengkap di public route, bersihkan sisa cookie yang menggantung
  if (!hasSession && isPublicRoute && (token || user)) {
    const response = NextResponse.next();
    response.cookies.delete('access_token');
    response.cookies.delete('refresh_token');
    response.cookies.delete('user');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.svg$).*)',
  ],
};