/**
 * CSRF token generation endpoint
 * Provides secure tokens for form submissions
 */
import { NextResponse } from 'next/server';
import { createSignedToken } from '@/lib/security/secrets';
import { applySecurityHeaders } from '@/lib/security/headers';

export async function GET() {
  try {
    // Generate CSRF token with 1 hour expiration
    const csrfToken = createSignedToken({
      type: 'csrf',
      timestamp: Date.now()
    }, 3600); // 1 hour

    const response = NextResponse.json({
      token: csrfToken,
      expiresIn: 3600,
      issuedAt: new Date().toISOString()
    });

    // Apply security headers
    return applySecurityHeaders(response, {
      allowCache: false // Never cache CSRF tokens
    });

  } catch (error) {
    console.error('CSRF token generation failed:', error);
    
    const response = NextResponse.json({
      error: 'Failed to generate security token'
    }, { status: 500 });

    return applySecurityHeaders(response, { allowCache: false });
  }
}
