/**
 * Health check endpoint for monitoring system status
 * Checks all critical services and dependencies
 */
import { NextRequest, NextResponse } from 'next/server';

// Define service check functions
interface ServiceCheck {
  name: string;
  check: () => Promise<{ status: 'healthy' | 'unhealthy'; details?: any; responseTime: number }>;
  timeout: number;
}

async function checkDatabase(): Promise<{ status: 'healthy' | 'unhealthy'; details?: any; responseTime: number }> {
  const start = Date.now();
  
  try {
    // Check Supabase connection
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      throw new Error('Supabase URL not configured');
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, {
      method: 'HEAD',
      headers: {
        'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`
      }
    });

    if (!response.ok) {
      throw new Error(`Database check failed: ${response.status}`);
    }

    return {
      status: 'healthy',
      details: { provider: 'supabase', region: 'us-east-1' },
      responseTime: Date.now() - start
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      details: { error: error instanceof Error ? error.message : 'Unknown error' },
      responseTime: Date.now() - start
    };
  }
}

async function checkStorage(): Promise<{ status: 'healthy' | 'unhealthy'; details?: any; responseTime: number }> {
  const start = Date.now();
  
  try {
    // Check storage by attempting to list a public bucket
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      throw new Error('Storage URL not configured');
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`, {
      method: 'GET',
      headers: {
        'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`
      }
    });

    if (!response.ok && response.status !== 403) {
      // 403 is acceptable - means we can reach storage but don't have list permissions
      throw new Error(`Storage check failed: ${response.status}`);
    }

    return {
      status: 'healthy',
      details: { provider: 'supabase-storage' },
      responseTime: Date.now() - start
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      details: { error: error instanceof Error ? error.message : 'Unknown error' },
      responseTime: Date.now() - start
    };
  }
}

async function checkEmailService(): Promise<{ status: 'healthy' | 'unhealthy'; details?: any; responseTime: number }> {
  const start = Date.now();
  
  try {
    if (!process.env.RESEND_API_KEY) {
      return {
        status: 'healthy',
        details: { provider: 'not-configured', note: 'Email service not required for basic functionality' },
        responseTime: Date.now() - start
      };
    }

    // Simple health check to Resend API
    const response = await fetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
      }
    });

    if (!response.ok) {
      throw new Error(`Email service check failed: ${response.status}`);
    }

    return {
      status: 'healthy',
      details: { provider: 'resend' },
      responseTime: Date.now() - start
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      details: { error: error instanceof Error ? error.message : 'Unknown error' },
      responseTime: Date.now() - start
    };
  }
}

async function checkExternalAPIs(): Promise<{ status: 'healthy' | 'unhealthy'; details?: any; responseTime: number }> {
  const start = Date.now();
  
  try {
    // Check backup endpoints
    const backupChecks = await Promise.allSettled([
      // Check Cloudflare backup if configured
      process.env.BACKUP_DOMAIN ? 
        fetch(`https://${process.env.BACKUP_DOMAIN}/api/health`, { 
          signal: AbortSignal.timeout(3000) 
        }) : 
        Promise.resolve({ ok: true, status: 200 })
    ]);

    const failedChecks = backupChecks.filter(result => 
      result.status === 'rejected' || 
      (result.status === 'fulfilled' && !result.value.ok)
    );

    if (failedChecks.length === backupChecks.length) {
      throw new Error('All external API checks failed');
    }

    return {
      status: 'healthy',
      details: { 
        checked: backupChecks.length,
        failed: failedChecks.length
      },
      responseTime: Date.now() - start
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      details: { error: error instanceof Error ? error.message : 'Unknown error' },
      responseTime: Date.now() - start
    };
  }
}

// Define all service checks
const serviceChecks: ServiceCheck[] = [
  { name: 'database', check: checkDatabase, timeout: 5000 },
  { name: 'storage', check: checkStorage, timeout: 3000 },
  { name: 'email', check: checkEmailService, timeout: 3000 },
  { name: 'external', check: checkExternalAPIs, timeout: 5000 }
];

async function runServiceCheck(serviceCheck: ServiceCheck) {
  try {
    // Race the check against a timeout
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), serviceCheck.timeout)
    );

    const result = await Promise.race([
      serviceCheck.check(),
      timeoutPromise
    ]);

    return {
      name: serviceCheck.name,
      ...result
    };
  } catch (error) {
    return {
      name: serviceCheck.name,
      status: 'unhealthy' as const,
      details: { 
        error: error instanceof Error ? error.message : 'Unknown error',
        timeout: serviceCheck.timeout
      },
      responseTime: serviceCheck.timeout
    };
  }
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Run all service checks in parallel
    const serviceResults = await Promise.all(
      serviceChecks.map(runServiceCheck)
    );

    // Calculate overall health
    const healthyServices = serviceResults.filter(result => result.status === 'healthy');
    const totalServices = serviceResults.length;
    const healthPercentage = (healthyServices.length / totalServices) * 100;

    // Determine overall status
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy';
    if (healthPercentage === 100) {
      overallStatus = 'healthy';
    } else if (healthPercentage >= 50) {
      overallStatus = 'degraded';
    } else {
      overallStatus = 'unhealthy';
    }

    const response = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      region: process.env.VERCEL_REGION || 'unknown',
      totalResponseTime: Date.now() - startTime,
      services: serviceResults,
      summary: {
        total: totalServices,
        healthy: healthyServices.length,
        unhealthy: totalServices - healthyServices.length,
        healthPercentage: Math.round(healthPercentage)
      }
    };

    // Set appropriate HTTP status code
    const httpStatus = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 207 : 503;

    return NextResponse.json(response, {
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.error('Health check error:', error);
    
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Health check failed',
      totalResponseTime: Date.now() - startTime
    }, {
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json'
      }
    });
  }
}

// Simple GET request for load balancer health checks
export async function HEAD() {
  try {
    // Quick basic health check for load balancers
    const isHealthy = true; // Basic server responsiveness
    
    return new Response(null, {
      status: isHealthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-cache'
      }
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
