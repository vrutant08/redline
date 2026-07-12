import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // Refresh the session — IMPORTANT: don't remove this
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // If user is not signed in and trying to access a protected route, redirect to /login
  const isLoginPage = request.nextUrl.pathname === '/login'
  const isLandingPage = request.nextUrl.pathname === '/'
  const isPublicPage = isLoginPage || isLandingPage

  console.log(`[Middleware] Path: ${request.nextUrl.pathname} | User logged in: ${!!user} | isPublicPage: ${isPublicPage}`)

  if (!user && !isPublicPage) {
    console.log(`[Middleware] Redirecting unauthenticated user from ${request.nextUrl.pathname} to /login`)
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // If user IS signed in and on a public page, redirect to the private console
  if (user && isPublicPage) {
    console.log(`[Middleware] Redirecting authenticated user from ${request.nextUrl.pathname} to /console`)
    const url = request.nextUrl.clone()
    url.pathname = '/console'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
