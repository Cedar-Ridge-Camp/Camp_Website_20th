/**
 * Sentry error monitoring setup for Cedar Ridge
 * Comprehensive error tracking with source maps and performance monitoring
 */

import * as Sentry from '@sentry/nextjs';

// Sentry configuration
const SENTRY_CONFIG = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV || 'development',
  release: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
  
  // Performance monitoring
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Session replay (optional)
  replaysSessionSampleRate: 0.1, // 10% of sessions
  replaysOnErrorSampleRate: 1.0, // 100% of sessions with errors
  
  // Error filtering
  beforeSend: (event: Sentry.Event) => {
    // Filter out non-critical errors in production
    if (process.env.NODE_ENV === 'production') {
      // Skip network errors that users can't control
      if (event.exception?.values?.[0]?.type === 'ChunkLoadError') {
        return null;
      }
      
      // Skip localhost errors in production builds
      if (event.request?.url?.includes('localhost')) {
        return null;
      }
      
      // Skip extension-related errors
      if (event.exception?.values?.[0]?.value?.includes('extension://')) {
        return null;
      }
    }
    
    return event;
  }
};

/**
 * Initialize Sentry for client-side monitoring
 */
export function initSentryClient(): void {
  if (!SENTRY_CONFIG.dsn) {
    console.warn('Sentry DSN not configured - error monitoring disabled');
    return;
  }

  Sentry.init({
    dsn: SENTRY_CONFIG.dsn,
    environment: SENTRY_CONFIG.environment,
    release: SENTRY_CONFIG.release,
    
    // Performance monitoring
    tracesSampleRate: SENTRY_CONFIG.tracesSampleRate,
    
    // Session replay
    replaysSessionSampleRate: SENTRY_CONFIG.replaysSessionSampleRate,
    replaysOnErrorSampleRate: SENTRY_CONFIG.replaysOnErrorSampleRate,
    
    // Error filtering
    beforeSend: SENTRY_CONFIG.beforeSend,
    
    // Additional integrations
    integrations: [
      Sentry.browserTracingIntegration({
        // Track all route changes
        routingInstrumentation: Sentry.nextRouterInstrumentation,
      }),
      Sentry.replayIntegration({
        // Mask sensitive data
        maskAllText: false,
        maskAllInputs: true,
        blockAllMedia: false,
      }),
    ],
    
    // Debug in development
    debug: process.env.NODE_ENV === 'development',
    
    // Additional options
    beforeBreadcrumb: (breadcrumb) => {
      // Filter out noisy breadcrumbs
      if (breadcrumb.category === 'console' && breadcrumb.level === 'log') {
        return null;
      }
      return breadcrumb;
    },
    
    // Set user context automatically
    initialScope: {
      tags: {
        component: 'cedar-ridge-frontend'
      }
    }
  });

  console.log('🔍 Sentry client monitoring initialized');
}

/**
 * Initialize Sentry for server-side monitoring
 */
export function initSentryServer(): void {
  if (!SENTRY_CONFIG.dsn) {
    return;
  }

  Sentry.init({
    dsn: SENTRY_CONFIG.dsn,
    environment: SENTRY_CONFIG.environment,
    release: SENTRY_CONFIG.release,
    
    // Lower sampling rate for server
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.05 : 1.0,
    
    // Server-specific options
    beforeSend: (event) => {
      // Add server context
      event.tags = {
        ...event.tags,
        component: 'cedar-ridge-backend'
      };
      
      return SENTRY_CONFIG.beforeSend(event);
    },
    
    // Additional server integrations
    integrations: [
      Sentry.nodeProfilingIntegration()
    ],
    
    debug: process.env.NODE_ENV === 'development'
  });

  console.log('🔍 Sentry server monitoring initialized');
}

/**
 * Custom error tracking utilities
 */
export class ErrorTracker {
  /**
   * Track form submission errors
   */
  static trackFormError(formType: string, error: Error, formData?: any) {
    Sentry.withScope((scope) => {
      scope.setTag('error_type', 'form_submission');
      scope.setTag('form_type', formType);
      scope.setContext('form_data', {
        hasEmail: !!formData?.email,
        hasName: !!formData?.name,
        hasMessage: !!formData?.message,
        fieldCount: formData ? Object.keys(formData).length : 0
      });
      Sentry.captureException(error);
    });
  }

  /**
   * Track API request errors
   */
  static trackAPIError(endpoint: string, method: string, status: number, error: Error) {
    Sentry.withScope((scope) => {
      scope.setTag('error_type', 'api_request');
      scope.setTag('api_endpoint', endpoint);
      scope.setTag('http_method', method);
      scope.setTag('http_status', status.toString());
      scope.setContext('request_info', {
        endpoint,
        method,
        status,
        timestamp: new Date().toISOString()
      });
      Sentry.captureException(error);
    });
  }

  /**
   * Track authentication errors
   */
  static trackAuthError(authType: string, error: Error) {
    Sentry.withScope((scope) => {
      scope.setTag('error_type', 'authentication');
      scope.setTag('auth_type', authType);
      scope.setLevel('warning'); // Auth errors are usually not critical
      Sentry.captureException(error);
    });
  }

  /**
   * Track payment/checkout errors
   */
  static trackPaymentError(paymentMethod: string, amount: number, error: Error) {
    Sentry.withScope((scope) => {
      scope.setTag('error_type', 'payment');
      scope.setTag('payment_method', paymentMethod);
      scope.setContext('payment_info', {
        amount,
        currency: 'USD',
        timestamp: new Date().toISOString()
      });
      scope.setLevel('error'); // Payment errors are critical
      Sentry.captureException(error);
    });
  }

  /**
   * Track performance issues
   */
  static trackPerformanceIssue(metricName: string, value: number, threshold: number) {
    if (value > threshold) {
      Sentry.withScope((scope) => {
        scope.setTag('issue_type', 'performance');
        scope.setTag('metric_name', metricName);
        scope.setContext('performance_data', {
          metric: metricName,
          value,
          threshold,
          exceeded_by: value - threshold,
          timestamp: new Date().toISOString()
        });
        Sentry.captureMessage(`Performance threshold exceeded: ${metricName}`, 'warning');
      });
    }
  }

  /**
   * Track business logic errors
   */
  static trackBusinessError(businessFunction: string, error: Error, context?: any) {
    Sentry.withScope((scope) => {
      scope.setTag('error_type', 'business_logic');
      scope.setTag('business_function', businessFunction);
      if (context) {
        scope.setContext('business_context', context);
      }
      Sentry.captureException(error);
    });
  }
}

/**
 * Set user context for error tracking
 */
export function setUserContext(user: {
  id?: string;
  email?: string;
  role?: string;
  subscription?: string;
}) {
  Sentry.setUser({
    id: user.id,
    email: user.email,
    // Don't include sensitive information
    role: user.role,
    subscription: user.subscription
  });
}

/**
 * Clear user context (on logout)
 */
export function clearUserContext() {
  Sentry.setUser(null);
}

/**
 * Add custom breadcrumb
 */
export function addBreadcrumb(message: string, category: string, data?: any) {
  Sentry.addBreadcrumb({
    message,
    category,
    data,
    level: 'info',
    timestamp: Date.now() / 1000
  });
}

/**
 * Performance monitoring utilities
 */
export class PerformanceMonitor {
  private static measurements = new Map<string, number>();

  /**
   * Start performance measurement
   */
  static startMeasurement(name: string): void {
    this.measurements.set(name, performance.now());
  }

  /**
   * End performance measurement and report to Sentry
   */
  static endMeasurement(name: string, metadata?: any): number {
    const startTime = this.measurements.get(name);
    if (!startTime) {
      console.warn(`No start time found for measurement: ${name}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.measurements.delete(name);

    // Report to Sentry as a transaction
    Sentry.withScope((scope) => {
      scope.setTag('measurement_type', 'custom');
      scope.setTag('measurement_name', name);
      if (metadata) {
        scope.setContext('measurement_metadata', metadata);
      }
      
      // Create a transaction for the measurement
      const transaction = Sentry.startTransaction({
        name: `Performance: ${name}`,
        op: 'measurement'
      });
      
      transaction.setMeasurement(name, duration, 'millisecond');
      transaction.finish();
    });

    return duration;
  }

  /**
   * Track API response time
   */
  static trackAPIPerformance(endpoint: string, method: string, duration: number, status: number) {
    const transaction = Sentry.startTransaction({
      name: `API: ${method} ${endpoint}`,
      op: 'http.client'
    });

    transaction.setTag('http.method', method);
    transaction.setTag('http.status_code', status.toString());
    transaction.setMeasurement('http.response_time', duration, 'millisecond');
    
    transaction.finish();
  }

  /**
   * Track component render performance
   */
  static trackComponentRender(componentName: string, renderTime: number) {
    if (renderTime > 16) { // Slower than 60fps
      Sentry.withScope((scope) => {
        scope.setTag('performance_type', 'component_render');
        scope.setTag('component_name', componentName);
        scope.setContext('render_performance', {
          component: componentName,
          renderTime,
          timestamp: new Date().toISOString()
        });
        
        if (renderTime > 100) { // Very slow render
          Sentry.captureMessage(`Slow component render: ${componentName}`, 'warning');
        }
      });
    }
  }
}

/**
 * Error boundary integration
 */
export function captureErrorBoundaryError(error: Error, errorInfo: any) {
  Sentry.withScope((scope) => {
    scope.setTag('error_type', 'react_error_boundary');
    scope.setContext('error_boundary_info', {
      componentStack: errorInfo.componentStack,
      errorBoundary: errorInfo.errorBoundary || 'unknown'
    });
    Sentry.captureException(error);
  });
}

/**
 * React hook for error tracking
 */
export function useErrorTracking() {
  return {
    trackError: (error: Error, context?: string) => {
      Sentry.withScope((scope) => {
        if (context) {
          scope.setTag('error_context', context);
        }
        Sentry.captureException(error);
      });
    },
    
    trackMessage: (message: string, level: Sentry.SeverityLevel = 'info') => {
      Sentry.captureMessage(message, level);
    },
    
    addBreadcrumb: (message: string, data?: any) => {
      addBreadcrumb(message, 'user_action', data);
    }
  };
}

/**
 * Manual error reporting for non-JavaScript errors
 */
export function reportManualError(description: string, details: any) {
  Sentry.withScope((scope) => {
    scope.setTag('error_type', 'manual_report');
    scope.setContext('manual_error_details', details);
    Sentry.captureMessage(description, 'error');
  });
}

/**
 * Configuration for different environments
 */
export const getSentryConfig = () => {
  const config = { ...SENTRY_CONFIG };
  
  switch (process.env.NODE_ENV) {
    case 'development':
      config.tracesSampleRate = 1.0;
      config.replaysSessionSampleRate = 1.0;
      break;
      
    case 'staging':
      config.tracesSampleRate = 0.5;
      config.replaysSessionSampleRate = 0.5;
      break;
      
    case 'production':
      config.tracesSampleRate = 0.1;
      config.replaysSessionSampleRate = 0.1;
      break;
  }
  
  return config;
};
