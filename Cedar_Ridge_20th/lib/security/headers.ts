/**
 * Security headers configuration for Cedar Ridge
 * Implements comprehensive security policies and privacy protection
 */
import { NextRequest, NextResponse } from 'next/server';

// Content Security Policy configuration
const CSP_DIRECTIVES = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'", // Required for Next.js hydration
    "'unsafe-eval'", // Required for Next.js development
    'https://challenges.cloudflare.com', // Turnstile
    'https://static.cloudflareinsights.com', // Cloudflare analytics
    'https://www.googletagmanager.com', // Google Analytics (if used)
    'https://www.google-analytics.com'
  ],
  'style-src': [
    "'self'",
    "'unsafe-inline'", // Required for styled-components and Tailwind
    'https://fonts.googleapis.com'
  ],
  'font-src': [
    "'self'",
    'https://fonts.gstatic.com',
    'data:' // For base64 encoded fonts
  ],
  'img-src': [
    "'self'",
    'data:', // For base64 images and SVGs
    'blob:', // For dynamically generated images
    'https://cdn.sanity.io', // Sanity CDN
    'https://*.supabase.co', // Supabase storage
    'https://images.unsplash.com', // If using Unsplash
    'https://www.googletagmanager.com' // Google Analytics
  ],
  'media-src': [
    "'self'",
    'https://cdn.sanity.io',
    'https://*.supabase.co'
  ],
  'connect-src': [
    "'self'",
    'https://api.resend.com', // Email service
    'https://*.supabase.co', // Supabase API
    'https://cdn.sanity.io', // Sanity API
    'https://challenges.cloudflare.com', // Turnstile
    'https://www.google-analytics.com', // Analytics
    'wss://*.supabase.co' // Supabase realtime
  ],
  'frame-src': [
    "'self'",
    'https://challenges.cloudflare.com' // Turnstile
  ],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'upgrade-insecure-requests': []
};

// Build CSP string
function buildCSP(): string {
  return Object.entries(CSP_DIRECTIVES)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

// Security headers configuration
export const SECURITY_HEADERS = {
  // HTTPS and transport security
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  
  // Content Security Policy
  'Content-Security-Policy': buildCSP(),
  
  // XSS Protection
  'X-XSS-Protection': '1; mode=block',
  
  // Content Type Protection
  'X-Content-Type-Options': 'nosniff',
  
  // Frame Protection
  'X-Frame-Options': 'DENY',
  
  // Referrer Policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  
  // Permissions Policy (formerly Feature Policy)
  'Permissions-Policy': [
    'camera=()',
    'microphone=()',
    'geolocation=(self)',
    'interest-cohort=()', // Disable FLoC
    'browsing-topics=()', // Disable Topics API
    'payment=()',
    'usb=()',
    'bluetooth=()',
    'magnetometer=()',
    'gyroscope=()',
    'accelerometer=()'
  ].join(', '),
  
  // Cross-Origin Policies
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  
  // Cache Control for sensitive pages
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  
  // Custom security headers
  'X-Permitted-Cross-Domain-Policies': 'none',
  'X-DNS-Prefetch-Control': 'off'
};

/**
 * Apply security headers to response
 */
export function applySecurityHeaders(
  response: NextResponse,
  options: {
    skipCSP?: boolean;
    allowCache?: boolean;
    customCSP?: Partial<typeof CSP_DIRECTIVES>;
  } = {}
): NextResponse {
  const { skipCSP = false, allowCache = false, customCSP } = options;
  
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    // Skip CSP if requested
    if (skipCSP && key === 'Content-Security-Policy') {
      return;
    }
    
    // Skip cache control if caching is allowed
    if (allowCache && key === 'Cache-Control') {
      return;
    }
    
    response.headers.set(key, value);
  });
  
  // Apply custom CSP if provided
  if (customCSP && !skipCSP) {
    const mergedDirectives = { ...CSP_DIRECTIVES, ...customCSP };
    const customCSPString = Object.entries(mergedDirectives)
      .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
      .join('; ');
    
    response.headers.set('Content-Security-Policy', customCSPString);
  }
  
  return response;
}

/**
 * Environment-specific CSP adjustments
 */
export function getEnvironmentCSP(): Partial<typeof CSP_DIRECTIVES> {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (isDevelopment) {
    return {
      'script-src': [
        ...CSP_DIRECTIVES['script-src'],
        "'unsafe-eval'", // Required for Next.js development
        'webpack://*' // Webpack dev server
      ],
      'connect-src': [
        ...CSP_DIRECTIVES['connect-src'],
        'ws://localhost:*', // Next.js dev server
        'http://localhost:*' // Local development
      ]
    };
  }
  
  return {};
}

/**
 * Security headers for static assets
 */
export const STATIC_ASSET_HEADERS = {
  'Cache-Control': 'public, max-age=31536000, immutable',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'cross-origin'
};

/**
 * Security headers for API routes
 */
export const API_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'Referrer-Policy': 'no-referrer'
};

/**
 * Middleware to check and enforce HTTPS
 */
export function enforceHTTPS(request: NextRequest): NextResponse | null {
  const protocol = request.headers.get('x-forwarded-proto') || 'https';
  const host = request.headers.get('host');
  
  // Redirect to HTTPS in production
  if (process.env.NODE_ENV === 'production' && protocol !== 'https') {
    return NextResponse.redirect(`https://${host}${request.nextUrl.pathname}${request.nextUrl.search}`, 301);
  }
  
  return null;
}

/**
 * Rate limiting configuration
 */
export const RATE_LIMITS = {
  // General API requests
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: 'Too many requests from this IP, please try again later.'
  },
  
  // Form submissions
  forms: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 form submissions per hour
    message: 'Too many form submissions. Please wait before submitting again.'
  },
  
  // Authentication attempts
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 login attempts per window
    message: 'Too many login attempts. Please try again later.'
  }
};

/**
 * Simple in-memory rate limiter (use Redis in production)
 */
class RateLimiter {
  private store = new Map<string, { count: number; resetTime: number }>();
  
  isAllowed(key: string, limit: { max: number; windowMs: number }): boolean {
    const now = Date.now();
    const record = this.store.get(key);
    
    if (!record || now > record.resetTime) {
      // First request or window expired
      this.store.set(key, { count: 1, resetTime: now + limit.windowMs });
      return true;
    }
    
    if (record.count >= limit.max) {
      return false; // Rate limit exceeded
    }
    
    // Increment count
    record.count++;
    this.store.set(key, record);
    return true;
  }
  
  // Cleanup expired entries periodically
  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.store.entries()) {
      if (now > record.resetTime) {
        this.store.delete(key);
      }
    }
  }
}

export const rateLimiter = new RateLimiter();

// Cleanup expired rate limit entries every 10 minutes
if (typeof window === 'undefined') {
  setInterval(() => {
    rateLimiter.cleanup();
  }, 10 * 60 * 1000);
}

/**
 * Get client IP address from request
 */
export function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  // Cloudflare provides the most reliable IP
  if (cfConnectingIP) return cfConnectingIP;
  if (realIP) return realIP;
  if (forwarded) return forwarded.split(',')[0].trim();
  
  // Fallback
  return request.ip || 'unknown';
}

/**
 * Security event logging
 */
export function logSecurityEvent(
  event: string,
  details: Record<string, any>,
  request?: NextRequest
) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event,
    ip: request ? getClientIP(request) : 'unknown',
    userAgent: request?.headers.get('user-agent') || 'unknown',
    url: request?.url || 'unknown',
    ...details
  };
  
  // In production, send to security monitoring service
  if (process.env.NODE_ENV === 'production') {
    console.warn('🔒 Security Event:', JSON.stringify(logEntry));
    
    // TODO: Send to monitoring service like Datadog, Sentry, etc.
    // await sendToMonitoringService(logEntry);
  } else {
    console.log('🔒 Security Event (dev):', logEntry);
  }
}
