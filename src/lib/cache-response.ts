import { NextResponse } from 'next/server'

/**
 * Cache response utility for Vercel Edge caching
 * Uses s-maxage for CDN caching and stale-while-revalidate for better performance
 * 
 * @param data - The data to return in the response
 * @param options - Caching options
 * @param options.revalidate - Cache duration in seconds (default: 60)
 * @param options.status - HTTP status code (default: 200)
 * @returns NextResponse with cache headers
 */
export function cachedResponse<T>(
    data: T,
    options?: {
        revalidate?: number
        status?: number
    }
): NextResponse<T> {
    const revalidate = options?.revalidate ?? 60
    const status = options?.status ?? 200

    return new NextResponse(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `s-maxage=${revalidate}, stale-while-revalidate=${revalidate - 1}`
        }
    }) as NextResponse<T>
}

/**
 * No-cache response for mutations (POST, PUT, DELETE, PATCH)
 * These should never be cached
 */
export function mutationResponse<T>(
    data: T,
    options?: { status?: number }
): NextResponse<T> {
    return NextResponse.json(data, {
        status: options?.status ?? 200,
        headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate'
        }
    })
}

/**
 * Long-cached response for rarely changing data (master data, holidays, etc.)
 * Uses 1 hour cache with SWR
 */
export function longCachedResponse<T>(data: T): NextResponse<T> {
    return cachedResponse(data, { revalidate: 3600 })
}
