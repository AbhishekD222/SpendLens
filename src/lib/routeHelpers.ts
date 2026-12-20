import { createIntakeGuard } from './intakeGuard';

/**
 * Separate in-memory rate-limit buckets for `/api/reports` and `/api/alerts`
 * so saving a report or alert never consumes `/api/intake` quota.
 */
export const reportsRateLimiter = createIntakeGuard();
export const alertsRateLimiter = createIntakeGuard();

export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0]?.trim();
    if (firstHop) return firstHop;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

export function resolveShareOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_APP_URL and fall back to request origin.
    }
  }
  return new URL(request.url).origin;
}
