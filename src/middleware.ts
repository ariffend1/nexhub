import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"
import { JWT } from "next-auth/jwt"
import { checkRateLimit, getRateLimitResponseHeaders } from '@/lib/ratelimit'

function addSecurityHeaders(response: NextResponse): NextResponse {
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.set('X-XSS-Protection', '1; mode=block')
    response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    if (process.env.NODE_ENV === 'production') {
        response.headers.set(
            'Content-Security-Policy',
            "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:;"
        )
    }
    return response
}

export default withAuth(
    function middleware(req) {
        // API Rate Limiting
        if (req.nextUrl.pathname.startsWith('/api') && !req.nextUrl.pathname.startsWith('/api/auth')) {
            const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown'
            const { success, limit, remaining, reset } = checkRateLimit(ip)

            if (!success) {
                return new NextResponse('Too Many Requests', {
                    status: 429,
                    headers: getRateLimitResponseHeaders(limit, remaining, reset)
                })
            }

            const response = NextResponse.next()
            const headers = getRateLimitResponseHeaders(limit, remaining, reset)
            Object.entries(headers).forEach(([key, value]) => {
                response.headers.set(key, value)
            })
            return addSecurityHeaders(response)
        }

        return addSecurityHeaders(NextResponse.next())
    },
    {
        callbacks: {
            authorized({ req, token }) {
                console.log('MIDDLEWARE CHECK:', req.nextUrl.pathname, 'Token:', token, 'Secret:', process.env.NEXTAUTH_SECRET);
                const isLoggedIn = !!token
                const nextUrl = req.nextUrl
                const pathname = nextUrl.pathname

                // Dashboard protection
                if (pathname.startsWith('/dashboard')) {
                    if (!isLoggedIn) {
                        return false
                    }

                    // RBAC for Admin routes
                    if (pathname.startsWith('/dashboard/admin')) {
                        const userToken = token as JWT
                        const role = userToken?.role
                        const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER']

                        if (!role || !allowedRoles.includes(role)) {
                            return false
                        }
                    }

                    return true
                }

                // API protection (allow auth endpoints)
                if (pathname.startsWith('/api')) {
                    if (pathname.startsWith('/api/auth')) return true
                    if (pathname.startsWith('/api/scan')) return true // Public scan endpoint
                    if (pathname.startsWith('/api/cron')) return true // Cron endpoint (self-secured)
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
