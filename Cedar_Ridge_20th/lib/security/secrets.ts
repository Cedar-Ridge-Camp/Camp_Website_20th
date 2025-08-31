/**
 * Secure secrets management for Cedar Ridge
 * Ensures no secrets leak to client bundles and proper environment handling
 */

// Server-side only secrets validation
const REQUIRED_SERVER_SECRETS = [
  'CSRF_SECRET',
  'SUPABASE_SERVICE_ROLE_KEY', // Server-only
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY'
] as const;

const OPTIONAL_SERVER_SECRETS = [
  'BACKUP_DOMAIN',
  'SANITY_API_TOKEN',
  'CONTACT_EMAIL',
  'BACKUP_EMAIL',
  'WEBHOOK_SECRET'
] as const;

// Client-safe environment variables (with NEXT_PUBLIC_ prefix)
const PUBLIC_ENV_VARS = [
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY', // Safe to expose
  'NEXT_PUBLIC_SANITY_PROJECT_ID',
  'NEXT_PUBLIC_SANITY_DATASET',
  'NEXT_PUBLIC_TURNSTILE_SITE_KEY', // Safe to expose
  'NEXT_PUBLIC_GA_ID'
] as const;

type ServerSecret = typeof REQUIRED_SERVER_SECRETS[number] | typeof OPTIONAL_SERVER_SECRETS[number];
type PublicEnvVar = typeof PUBLIC_ENV_VARS[number];

/**
 * Type-safe server secret access
 * Throws error if accessed on client-side
 */
export function getServerSecret(key: ServerSecret): string | undefined {
  // Ensure this only runs on server
  if (typeof window !== 'undefined') {
    throw new Error(`Attempted to access server secret "${key}" on client side. This is a security violation.`);
  }
  
  const value = process.env[key];
  
  // Check if required secret is missing
  if (!value && REQUIRED_SERVER_SECRETS.includes(key as any)) {
    console.error(`❌ Required server secret "${key}" is not set`);
    
    // In development, provide helpful guidance
    if (process.env.NODE_ENV === 'development') {
      console.log(`💡 Add ${key} to your .env.local file`);
    }
    
    throw new Error(`Required server secret "${key}" is not configured`);
  }
  
  return value;
}

/**
 * Type-safe public environment variable access
 * Safe to use on client-side
 */
export function getPublicEnvVar(key: PublicEnvVar): string | undefined {
  return process.env[key];
}

/**
 * Validate all required secrets are present (server-side only)
 */
export function validateServerSecrets(): {
  valid: boolean;
  missing: string[];
  warnings: string[];
} {
  if (typeof window !== 'undefined') {
    throw new Error('validateServerSecrets() should only be called on the server');
  }
  
  const missing: string[] = [];
  const warnings: string[] = [];
  
  // Check required secrets
  for (const secret of REQUIRED_SERVER_SECRETS) {
    if (!process.env[secret]) {
      missing.push(secret);
    }
  }
  
  // Check optional secrets (warnings only)
  for (const secret of OPTIONAL_SERVER_SECRETS) {
    if (!process.env[secret]) {
      warnings.push(`Optional secret "${secret}" is not set`);
    }
  }
  
  return {
    valid: missing.length === 0,
    missing,
    warnings
  };
}

/**
 * Generate secure random tokens
 */
export function generateSecureToken(length: number = 32): string {
  if (typeof window !== 'undefined') {
    // Client-side: use crypto.getRandomValues
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  } else {
    // Server-side: use Node.js crypto
    const crypto = require('crypto');
    return crypto.randomBytes(length).toString('hex');
  }
}

/**
 * Hash sensitive data (server-side only)
 */
export function hashSensitiveData(data: string, salt?: string): string {
  if (typeof window !== 'undefined') {
    throw new Error('Hashing should only be done on the server');
  }
  
  const crypto = require('crypto');
  const actualSalt = salt || getServerSecret('CSRF_SECRET') || 'default-salt';
  
  return crypto
    .pbkdf2Sync(data, actualSalt, 10000, 64, 'sha512')
    .toString('hex');
}

/**
 * Create signed tokens (server-side only)
 */
export function createSignedToken(payload: Record<string, any>, expiresIn: number = 3600): string {
  if (typeof window !== 'undefined') {
    throw new Error('Token signing should only be done on the server');
  }
  
  const crypto = require('crypto');
  const secret = getServerSecret('CSRF_SECRET');
  
  const tokenData = {
    ...payload,
    exp: Date.now() + (expiresIn * 1000),
    iat: Date.now()
  };
  
  const base64Payload = Buffer.from(JSON.stringify(tokenData)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(base64Payload)
    .digest('base64url');
  
  return `${base64Payload}.${signature}`;
}

/**
 * Verify signed tokens (server-side only)
 */
export function verifySignedToken(token: string): { valid: boolean; payload?: any; error?: string } {
  if (typeof window !== 'undefined') {
    throw new Error('Token verification should only be done on the server');
  }
  
  try {
    const crypto = require('crypto');
    const secret = getServerSecret('CSRF_SECRET');
    
    const [base64Payload, signature] = token.split('.');
    if (!base64Payload || !signature) {
      return { valid: false, error: 'Invalid token format' };
    }
    
    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(base64Payload)
      .digest('base64url');
    
    if (signature !== expectedSignature) {
      return { valid: false, error: 'Invalid token signature' };
    }
    
    // Parse payload
    const payload = JSON.parse(Buffer.from(base64Payload, 'base64url').toString());
    
    // Check expiration
    if (payload.exp && Date.now() > payload.exp) {
      return { valid: false, error: 'Token expired' };
    }
    
    return { valid: true, payload };
  } catch (error) {
    return { valid: false, error: 'Token verification failed' };
  }
}

/**
 * Environment-specific configuration
 */
export function getEnvironmentConfig() {
  const isDevelopment = process.env.NODE_ENV === 'development';
  const isProduction = process.env.NODE_ENV === 'production';
  
  return {
    isDevelopment,
    isProduction,
    
    // Security settings based on environment
    security: {
      enableCSRF: isProduction,
      enableRateLimiting: isProduction,
      enableSecurityHeaders: true,
      enableTurnstile: isProduction && !!getPublicEnvVar('NEXT_PUBLIC_TURNSTILE_SITE_KEY'),
      logSecurityEvents: true
    },
    
    // Feature flags
    features: {
      enableAnalytics: isProduction && !!getPublicEnvVar('NEXT_PUBLIC_GA_ID'),
      enableSanity: !!getPublicEnvVar('NEXT_PUBLIC_SANITY_PROJECT_ID'),
      enableSupabase: !!getPublicEnvVar('NEXT_PUBLIC_SUPABASE_URL'),
      enableEmail: !!getServerSecret('RESEND_API_KEY')
    }
  };
}

/**
 * Sanitize environment variables for client-side logging
 */
export function getSafeEnvironmentInfo() {
  return {
    nodeEnv: process.env.NODE_ENV,
    platform: typeof window !== 'undefined' ? 'client' : 'server',
    hasSupabase: !!getPublicEnvVar('NEXT_PUBLIC_SUPABASE_URL'),
    hasTurnstile: !!getPublicEnvVar('NEXT_PUBLIC_TURNSTILE_SITE_KEY'),
    hasSanity: !!getPublicEnvVar('NEXT_PUBLIC_SANITY_PROJECT_ID'),
    // Never include actual secret values
    secrets: {
      csrfConfigured: typeof window === 'undefined' ? !!process.env.CSRF_SECRET : 'unknown',
      emailConfigured: typeof window === 'undefined' ? !!process.env.RESEND_API_KEY : 'unknown',
      turnstileConfigured: typeof window === 'undefined' ? !!process.env.TURNSTILE_SECRET_KEY : 'unknown'
    }
  };
}

/**
 * Redact sensitive information from logs
 */
export function redactSensitiveData(obj: any): any {
  const sensitiveKeys = [
    'password', 'token', 'secret', 'key', 'auth', 'credential',
    'email', 'phone', 'ssn', 'credit', 'card', 'account'
  ];
  
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(redactSensitiveData);
  }
  
  const redacted: any = {};
  
  for (const [key, value] of Object.entries(obj)) {
    const keyLower = key.toLowerCase();
    const isSensitive = sensitiveKeys.some(sensitive => keyLower.includes(sensitive));
    
    if (isSensitive && typeof value === 'string') {
      // Redact but show length and first/last characters for debugging
      if (value.length <= 4) {
        redacted[key] = '***';
      } else {
        redacted[key] = `${value[0]}***${value[value.length - 1]} (${value.length} chars)`;
      }
    } else if (typeof value === 'object') {
      redacted[key] = redactSensitiveData(value);
    } else {
      redacted[key] = value;
    }
  }
  
  return redacted;
}

/**
 * Bundle analyzer to detect accidentally exposed secrets
 */
export function detectExposedSecrets(bundleContent: string): {
  exposed: boolean;
  findings: Array<{ type: string; preview: string; line?: number }>;
} {
  const findings: Array<{ type: string; preview: string; line?: number }> = [];
  
  // Patterns that might indicate exposed secrets
  const secretPatterns = [
    { type: 'API Key', pattern: /[a-zA-Z0-9]{32,}/ },
    { type: 'JWT Token', pattern: /eyJ[A-Za-z0-9-_]+\.eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_.+/=]+/ },
    { type: 'Database URL', pattern: /postgresql:\/\/.*:.*@.*:.*\/.*/ },
    { type: 'Private Key', pattern: /-----BEGIN.*PRIVATE KEY-----/ },
    { type: 'Environment Secret', pattern: /process\.env\.(?!NEXT_PUBLIC_)[A-Z_]+/ }
  ];
  
  const lines = bundleContent.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    for (const { type, pattern } of secretPatterns) {
      const matches = line.match(pattern);
      if (matches) {
        findings.push({
          type,
          preview: matches[0].substring(0, 50) + (matches[0].length > 50 ? '...' : ''),
          line: i + 1
        });
      }
    }
  }
  
  return {
    exposed: findings.length > 0,
    findings
  };
}

/**
 * Development helper to check environment setup
 */
export function checkEnvironmentSetup() {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }
  
  console.log('🔍 Checking environment setup...');
  
  try {
    const validation = validateServerSecrets();
    
    if (validation.valid) {
      console.log('✅ All required secrets are configured');
    } else {
      console.error('❌ Missing required secrets:', validation.missing);
      console.log('💡 Add these to your .env.local file:');
      validation.missing.forEach(secret => {
        console.log(`   ${secret}=your_${secret.toLowerCase()}_here`);
      });
    }
    
    if (validation.warnings.length > 0) {
      console.warn('⚠️ Optional configurations:', validation.warnings);
    }
    
    const config = getEnvironmentConfig();
    console.log('🔧 Environment configuration:', {
      ...config,
      // Don't log actual secrets
      secrets: 'redacted'
    });
    
  } catch (error) {
    console.error('Failed to validate environment:', error);
  }
}
