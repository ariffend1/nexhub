import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(prisma) as any,
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" },
                portal: { label: "Portal", type: "text" } // 'standard' or 'root'
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null
                }

                let user;
                try {
                    user = await prisma.user.findUnique({
                        where: {
                            email: credentials.email
                        }
                    })
                } catch (dbError) {
                    console.error("LOGIN ERROR: Database Connection Failed", dbError)
                    return null
                }

                if (!user) {
                    return null
                }

                // 1. Check Password
                const isPasswordValid = await bcrypt.compare(
                    credentials.password,
                    user.password
                )

                if (!isPasswordValid) {
                    return null
                }

                // 2. Check Approval Status
                if (!user.isApproved) {
                    throw new Error("Account suspended or pending approval.")
                }

                // 3. Portal Security Check
                const portal = credentials.portal || 'standard'

                if (portal === 'root') {
                    // Only SUPER_ADMIN can login via Root Portal
                    if (user.role !== 'SUPER_ADMIN') {
                        return null // Silently fail to not reveal user existence
                    }
                } else {
                    // Standard Portal: SUPER_ADMIN cannot login here (Stealth Mode)
                    if (user.role === 'SUPER_ADMIN') {
                        return null
                    }
                }

                return {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                }
            }
        })
    ],
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60, // 30 days
        updateAge: 0, // Force update on every request to prevent stale data
    },
    callbacks: {
        async session({ session, token }) {
            if (session.user) {
                (session.user as any).id = token.id;
                (session.user as any).role = token.role;
            }
            return session
        },
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = (user as any).role;
            }
            return token
        }
    },
    pages: {
        signIn: '/login',
    }
}
