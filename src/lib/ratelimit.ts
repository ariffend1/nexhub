/**
 * Simple In-Memory Rate Limiter
 * 
 * Note: In a serverless environment (like Vercel), this in-memory cache 
 * is not shared across lambda instances. For strict global rate limiting, 
 * use Redis (e.g., @upstash/ratelimit).
 * 
 * This implementation helps prevent single-instance abuse and basic DOS.
 */

interface RateLimitData {
    count: number
    resetAt: number
}

const rateLimitMap = new Map<string, RateLimitData>()
const WINDOW_SIZE_MS = 60 * 1000 // 1 minute
const MAX_REQUESTS = 100 // 100 requests per minute

// Cleanup interval (every 5 minutes)
setInterval(() => {
    const now = Date.now()
    rateLimitMap.forEach((data, key) => {
        if (now > data.resetAt) {
            rateLimitMap.delete(key)
        }
    })
}, 5 * 60 * 1000)

export function checkRateLimit(ip: string): { success: boolean; limit: number; remaining: number; reset: number } {
    const now = Date.now()
    const data = rateLimitMap.get(ip)

    if (!data) {
        // First request
        const resetAt = now + WINDOW_SIZE_MS
        rateLimitMap.set(ip, {
            count: 1,
            resetAt
        })
        return { success: true, limit: MAX_REQUESTS, remaining: MAX_REQUESTS - 1, reset: resetAt }
    }

    if (now > data.resetAt) {
        // Window expired, reset
        const resetAt = now + WINDOW_SIZE_MS
        rateLimitMap.set(ip, {
            count: 1,
            resetAt
        })
        return { success: true, limit: MAX_REQUESTS, remaining: MAX_REQUESTS - 1, reset: resetAt }
    }

    if (data.count >= MAX_REQUESTS) {
        // Limit exceeded
        return { success: false, limit: MAX_REQUESTS, remaining: 0, reset: data.resetAt }
    }

    // Increment count
    data.count++
    return { success: true, limit: MAX_REQUESTS, remaining: MAX_REQUESTS - data.count, reset: data.resetAt }
}

/**
 * Helper specifically for Middleware
 */
export function getRateLimitResponseHeaders(limit: number, remaining: number, reset: number) {
    return {
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': reset.toString()
    }
}
