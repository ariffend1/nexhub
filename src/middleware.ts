import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
    function middleware(_req) {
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
                const isOnDashboard = req.nextUrl.pathname.startsWith('/dashboard')
                const isOnApi = req.nextUrl.pathname.startsWith('/api') && !req.nextUrl.pathname.startsWith('/api/auth')

                if (isOnDashboard || isOnApi) {
                    if (isLoggedIn) return true
                    return false
                }
                return true
            },
        },
    }
)

export const config = {
    matcher: ['/dashboard/:path*', '/api/((?!scan|auth|holidays|admin/sync-holidays).*)'],
}
