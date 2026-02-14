import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"
import { JWT } from "next-auth/jwt"

export default withAuth(
    function middleware(req) {
        const response = NextResponse.next()

        // Security Headers for Production
        response.headers.set('X-Frame-Options', 'DENY')
        response.headers.set('X-Content-Type-Options', 'nosniff')
        response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
        response.headers.set('X-XSS-Protection', '1; mode=block')
        response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

        // CSP Header (adjust as needed for your app)
        if (process.env.NODE_ENV === 'production') {
            response.headers.set(
                'Content-Security-Policy',
                "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:;"
            )
        }

        return response
    },
    {
        callbacks: {
            authorized({ req, token }) {
                const isLoggedIn = !!token
                const nextUrl = req.nextUrl
                const pathname = nextUrl.pathname

                console.log(`[Middleware] Checking auth for: ${pathname}, isLoggedIn: ${isLoggedIn}`)

                // Dashboard protection
                if (pathname.startsWith('/dashboard')) {
                    if (!isLoggedIn) {
                        console.log(`[Middleware] Redirecting to login for: ${pathname}`)
                        return false
                    }

                    // RBAC for Admin routes
                    if (pathname.startsWith('/dashboard/admin')) {
                        const userToken = token as JWT
                        const role = userToken?.role
                        const allowedRoles = ['SUPER_ADMIN', 'ADMIN']

                        // Check if role is allowed
                        if (!role || !allowedRoles.includes(role)) {
                            console.log(`[Middleware] Access denied for ${role} to ${pathname}`)
                            return false
                        }
                    }

                    return true
                }

                // API protection (allow auth endpoints)
                if (pathname.startsWith('/api')) {
                    if (pathname.startsWith('/api/auth')) return true
                    if (pathname.startsWith('/api/scan')) return true // Public scan endpoint
                    if (isLoggedIn) return true
                    return false
                }

                return true
            },
        },
    }
)

export const config = {
    matcher: ['/dashboard/:path*', '/api/:path*']
}
