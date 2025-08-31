/**
 * Next.js middleware for Cedar Ridge security and privacy
 * Handles HTTPS enforcement, security headers, rate limiting, and CSRF protection
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  applySecurityHeaders,
  enforceHTTPS,
  getEnvironmentCSP,
  rateLimiter,
  RATE_LIMITS,
  getClientIP,
  logSecurityEvent,
  STATIC_ASSET_HEADERS,
  API_SECURITY_HEADERS
} from './lib/security/headers';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const clientIP = getClientIP(request);
  
  // Enforce HTTPS redirect
  const httpsRedirect = enforceHTTPS(request);
  if (httpsRedirect) {
    logSecurityEvent('https_redirect', { url: request.url }, request);
    return httpsRedirect;
  }
  
  // Security headers base response
  const response = NextResponse.next();
  
  // Apply rate limiting based on route type
  if (pathname.startsWith('/api/')) {
    // API rate limiting
    const limit = pathname.includes('contact') || pathname.includes('form') 
      ? RATE_LIMITS.forms 
      : RATE_LIMITS.api;
    
    if (!rateLimiter.isAllowed(clientIP, limit)) {
      logSecurityEvent('rate_limit_exceeded', { 
        limit: limit.max,
        window: limit.windowMs,
        path: pathname 
      }, request);
      
      return new NextResponse(JSON.stringify({
        error: 'Rate limit exceeded',
        message: limit.message,
        retryAfter: Math.ceil(limit.windowMs / 1000)
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(Math.ceil(limit.windowMs / 1000)),
          ...API_SECURITY_HEADERS
        }
      });
    }
    
    // Apply API security headers
    Object.entries(API_SECURITY_HEADERS).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
  }
  
  // Handle static assets
  if (pathname.startsWith('/_next/static/') || 
      pathname.startsWith('/images/') ||
      pathname.startsWith('/fonts/') ||
      pathname.startsWith('/icons/')) {
    
    Object.entries(STATIC_ASSET_HEADERS).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
  
  // CSRF Protection for form submissions
  if (request.method === 'POST' && pathname.startsWith('/api/')) {
    const csrfToken = request.headers.get('x-csrf-token');
    const referer = request.headers.get('referer');
    const origin = request.headers.get('origin');
    
    // Check CSRF token
    if (!csrfToken || !isValidCSRFToken(csrfToken)) {
      logSecurityEvent('csrf_token_invalid', { 
        hasToken: !!csrfToken,
        path: pathname 
      }, request);
      
      return new NextResponse(JSON.stringify({
        error: 'Invalid or missing CSRF token'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Check origin/referer
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_SITE_URL,
      'https://cedarridge.com',
      'https://www.cedarridge.com'
    ].filter(Boolean);
    
    if (origin && !allowedOrigins.some(allowed => origin.startsWith(allowed))) {
      logSecurityEvent('csrf_origin_mismatch', { 
        origin,
        referer,
        path: pathname 
      }, request);
      
      return new NextResponse(JSON.stringify({
        error: 'Request origin not allowed'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
  
  // Bot detection and blocking
  const userAgent = request.headers.get('user-agent') || '';
  if (isSuspiciousBot(userAgent)) {
    logSecurityEvent('suspicious_bot_blocked', { 
      userAgent,
      path: pathname 
    }, request);
    
    return new NextResponse('Access denied', { status: 403 });
  }
  
  // Apply security headers with environment-specific CSP
  return applySecurityHeaders(response, {
    customCSP: getEnvironmentCSP(),
    allowCache: pathname.startsWith('/images/') || pathname.startsWith('/_next/static/')
  });
}

/**
 * Validate CSRF token
 */
function isValidCSRFToken(token: string): boolean {
  try {
    // Simple validation - in production, use proper JWT or signed tokens
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [timestamp, hash] = decoded.split(':');
    
    // Check if token is not too old (1 hour)
    const tokenTime = parseInt(timestamp);
    const now = Date.now();
    if (now - tokenTime > 60 * 60 * 1000) {
      return false;
    }
    
    // Verify hash (simplified - use proper HMAC in production)
    const expectedHash = Buffer.from(`${timestamp}:${process.env.CSRF_SECRET || 'default-secret'}`).toString('base64');
    return hash === expectedHash;
  } catch {
    return false;
  }
}

/**
 * Detect suspicious bots and scrapers
 */
function isSuspiciousBot(userAgent: string): boolean {
  const suspiciousBots = [
    /aggressive/i,
    /attack/i,
    /backdoor/i,
    /evil/i,
    /hack/i,
    /injection/i,
    /malware/i,
    /scan/i,
    /virus/i,
    /wget/i,
    /curl/i,
    /python-requests/i,
    // Add specific bad actors
    /ahrefsbot/i,
    /mj12bot/i,
    /dotbot/i,
    /semrushbot/i
  ];
  
  return suspiciousBots.some(pattern => pattern.test(userAgent));
}

/**
 * Generate CSRF token for client
 */
export function generateCSRFToken(): string {
  const timestamp = Date.now().toString();
  const hash = Buffer.from(`${timestamp}:${process.env.CSRF_SECRET || 'default-secret'}`).toString('base64');
  const token = Buffer.from(`${timestamp}:${hash}`).toString('base64');
  return token;
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json (PWA manifest)
     * - sw.js (service worker)
     * - robots.txt (SEO)
     * - sitemap.xml (SEO)
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|robots.txt|sitemap.xml).*)',
  ],
};
