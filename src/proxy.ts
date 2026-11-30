import { NextRequest, NextResponse } from 'next/server'

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  const language = path === '/en' || path.startsWith('/en/') ? 'en' : 'zh-CN'
  const headers = new Headers(request.headers)
  headers.set('x-site-language', language)
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/', '/about', '/friends', '/projects/:path*', '/blog/:path*', '/en/:path*'] }
