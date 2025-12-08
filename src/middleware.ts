import { withAuth } from "next-auth/middleware"

export default withAuth({
    callbacks: {
        authorized({ req, token }) {
            const isLoggedIn = !!token
            const isOnDashboard = req.nextUrl.pathname.startsWith('/dashboard')
            const isOnApi = req.nextUrl.pathname.startsWith('/api') && !req.nextUrl.pathname.startsWith('/api/auth')

            if (isOnDashboard || isOnApi) {
                if (isLoggedIn) return true
                return false // Redirect to login
            }
            return true
        },
    },
})

export const config = {
    matcher: ['/dashboard/:path*', '/api/((?!scan).*)'],
}
