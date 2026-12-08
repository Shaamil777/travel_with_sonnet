import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Add middleware logic here for auth and role checking
  // This will be implemented later
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/cms/:path*',
    '/crm/:path*',
    '/sequences/:path*',
    '/users/:path*',
    '/api/:path*',
  ]
}
