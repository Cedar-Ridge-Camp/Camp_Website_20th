/**
 * Core Web Vitals monitoring for Cedar Ridge
 * Tracks LCP, FID, CLS, FCP, TTFB and reports to analytics
 */

import { getCLS, getFID, getFCP, getLCP, getTTFB, Metric } from 'web-vitals';
import { analytics } from '@/lib/analytics/plausible';
import { PerformanceMonitor } from '@/lib/monitoring/sentry';

// Performance thresholds (Google recommended values)
export const PERFORMANCE_THRESHOLDS = {
  // Core Web Vitals
  LCP: { good: 2500, needs_improvement: 4000 }, // Largest Contentful Paint
  FID: { good: 100, needs_improvement: 300 },   // First Input Delay  
  CLS: { good: 0.1, needs_improvement: 0.25 },  // Cumulative Layout Shift
  
  // Additional metrics
  FCP: { good: 1800, needs_improvement: 3000 }, // First Contentful Paint
  TTFB: { good: 800, needs_improvement: 1800 }, // Time To First Byte
  
  // Custom metrics
  page_load: { good: 3000, needs_improvement: 5000 },
  api_response: { good: 500, needs_improvement: 1000 },
  form_submission: { good: 2000, needs_improvement: 4000 }
} as const;

export type VitalMetric = keyof typeof PERFORMANCE_THRESHOLDS;
export type PerformanceRating = 'good' | 'needs-improvement' | 'poor';

/**
 * Core Web Vitals tracking class
 */
export class WebVitalsTracker {
  private static instance: WebVitalsTracker;
  private vitalsData: Map<string, Metric> = new Map();
  private customMetrics: Map<string, number> = new Map();
  private isInitialized = false;

  static getInstance(): WebVitalsTracker {
    if (!WebVitalsTracker.instance) {
      WebVitalsTracker.instance = new WebVitalsTracker();
    }
    return WebVitalsTracker.instance;
  }

  /**
   * Initialize Web Vitals tracking
   */
  init(): void {
    if (this.isInitialized || typeof window === 'undefined') {
      return;
    }

    try {
      // Track Core Web Vitals
      getCLS(this.onVital.bind(this));
      getFID(this.onVital.bind(this));
      getFCP(this.onVital.bind(this));
      getLCP(this.onVital.bind(this));
      getTTFB(this.onVital.bind(this));

      // Track custom performance metrics
      this.trackCustomMetrics();
      
      // Send vitals data before page unload
      this.setupUnloadListener();

      this.isInitialized = true;
      console.log('📊 Web Vitals tracking initialized');
    } catch (error) {
      console.error('Failed to initialize Web Vitals tracking:', error);
    }
  }

  /**
   * Handle vital metric updates
   */
  private onVital(metric: Metric): void {
    // Store the metric
    this.vitalsData.set(metric.name, metric);
    
    // Get performance rating
    const rating = this.getRating(metric.name as VitalMetric, metric.value);
    
    // Report to analytics
    this.reportVitalToAnalytics(metric, rating);
    
    // Report to Sentry if performance is poor
    if (rating === 'poor') {
      this.reportVitalToSentry(metric, rating);
    }

    // Log in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 ${metric.name}:`, {
        value: metric.value,
        rating,
        entries: metric.entries.length
      });
    }
  }

  /**
   * Track custom performance metrics
   */
  private trackCustomMetrics(): void {
    // Track page load time
    window.addEventListener('load', () => {
      const loadTime = performance.now();
      this.trackCustomMetric('page_load', loadTime);
    });

    // Track navigation timing
    if (performance.getEntriesByType) {
      const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navEntry) {
        // DNS lookup time
        if (navEntry.domainLookupEnd && navEntry.domainLookupStart) {
          this.trackCustomMetric('dns_lookup', navEntry.domainLookupEnd - navEntry.domainLookupStart);
        }
        
        // TCP connection time
        if (navEntry.connectEnd && navEntry.connectStart) {
          this.trackCustomMetric('tcp_connection', navEntry.connectEnd - navEntry.connectStart);
        }
        
        // Server response time
        if (navEntry.responseEnd && navEntry.requestStart) {
          this.trackCustomMetric('server_response', navEntry.responseEnd - navEntry.requestStart);
        }
        
        // DOM processing time
        if (navEntry.domComplete && navEntry.domLoading) {
          this.trackCustomMetric('dom_processing', navEntry.domComplete - navEntry.domLoading);
        }
      }
    }

    // Track resource loading performance
    this.trackResourcePerformance();
  }

  /**
   * Track resource loading performance
   */
  private trackResourcePerformance(): void {
    // Monitor large images
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.entryType === 'resource') {
          const resourceEntry = entry as PerformanceResourceTiming;
          
          // Track slow resources
          if (resourceEntry.duration > 1000) {
            this.trackCustomMetric('slow_resource_load', resourceEntry.duration);
            
            // Report slow images specifically
            if (resourceEntry.name.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i)) {
              analytics.trackEvent('Page Load Performance', {
                page_type: 'resource_performance',
                load_time: Math.round(resourceEntry.duration),
                cls: 0,
                fid: 0,
                lcp: 0
              });
            }
          }
        }
      });
    });

    observer.observe({ entryTypes: ['resource'] });
  }

  /**
   * Track custom metric
   */
  trackCustomMetric(name: string, value: number): void {
    this.customMetrics.set(name, value);
    
    // Report to analytics if it's a tracked metric
    if (name in PERFORMANCE_THRESHOLDS) {
      const rating = this.getRating(name as VitalMetric, value);
      
      analytics.trackEvent('Page Load Performance', {
        page_type: `custom_${name}`,
        load_time: Math.round(value),
        cls: 0,
        fid: 0,
        lcp: 0
      });

      // Report poor performance to Sentry
      if (rating === 'poor') {
        PerformanceMonitor.trackPerformanceIssue(
          name, 
          value, 
          PERFORMANCE_THRESHOLDS[name as VitalMetric].needs_improvement
        );
      }
    }
  }

  /**
   * Get performance rating for a metric
   */
  private getRating(metricName: VitalMetric, value: number): PerformanceRating {
    const thresholds = PERFORMANCE_THRESHOLDS[metricName];
    if (!thresholds) return 'good';

    if (value <= thresholds.good) return 'good';
    if (value <= thresholds.needs_improvement) return 'needs-improvement';
    return 'poor';
  }

  /**
   * Report vital to analytics
   */
  private reportVitalToAnalytics(metric: Metric, rating: PerformanceRating): void {
    // Get page type from URL
    const pageType = this.getPageType();
    
    // Report to Plausible
    analytics.trackEvent('Page Load Performance', {
      page_type: pageType,
      load_time: Math.round(metric.value),
      cls: metric.name === 'CLS' ? Math.round(metric.value * 1000) / 1000 : 0,
      fid: metric.name === 'FID' ? Math.round(metric.value) : 0,
      lcp: metric.name === 'LCP' ? Math.round(metric.value) : 0
    });

    // Track specific metric with rating
    analytics.trackEvent('Page Load Performance', {
      page_type: `${metric.name.toLowerCase()}_${rating}`,
      load_time: Math.round(metric.value),
      cls: 0,
      fid: 0,
      lcp: 0
    });
  }

  /**
   * Report vital to Sentry for poor performance
   */
  private reportVitalToSentry(metric: Metric, rating: PerformanceRating): void {
    PerformanceMonitor.trackPerformanceIssue(
      metric.name,
      metric.value,
      PERFORMANCE_THRESHOLDS[metric.name as VitalMetric]?.good || 0
    );
  }

  /**
   * Get page type from current URL
   */
  private getPageType(): string {
    if (typeof window === 'undefined') return 'unknown';
    
    const pathname = window.location.pathname;
    
    if (pathname === '/') return 'home';
    if (pathname.startsWith('/about')) return 'about';
    if (pathname.startsWith('/programs')) return 'programs';
    if (pathname.startsWith('/gallery')) return 'gallery';
    if (pathname.startsWith('/contact')) return 'contact';
    if (pathname.startsWith('/20th-anniversary')) return 'anniversary';
    if (pathname.startsWith('/blog')) return 'blog';
    
    return 'other';
  }

  /**
   * Setup listener to send data before page unload
   */
  private setupUnloadListener(): void {
    // Send any remaining vitals data before unload
    const sendVitalsData = () => {
      this.sendBatchVitalsData();
    };

    // Use multiple events to catch different unload scenarios
    window.addEventListener('beforeunload', sendVitalsData);
    window.addEventListener('pagehide', sendVitalsData);
    
    // Also send data on visibility change (mobile focus changes)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        sendVitalsData();
      }
    });
  }

  /**
   * Send batch vitals data
   */
  private sendBatchVitalsData(): void {
    const vitalsSnapshot = this.getVitalsSnapshot();
    
    if (Object.keys(vitalsSnapshot).length > 0) {
      // Send to analytics
      analytics.trackEvent('Page Load Performance', {
        page_type: 'batch_vitals',
        load_time: vitalsSnapshot.page_load || 0,
        cls: vitalsSnapshot.CLS || 0,
        fid: vitalsSnapshot.FID || 0,
        lcp: vitalsSnapshot.LCP || 0
      });
    }
  }

  /**
   * Get current vitals snapshot
   */
  getVitalsSnapshot(): Record<string, number> {
    const snapshot: Record<string, number> = {};
    
    // Add Web Vitals
    this.vitalsData.forEach((metric, name) => {
      snapshot[name] = metric.value;
    });
    
    // Add custom metrics
    this.customMetrics.forEach((value, name) => {
      snapshot[name] = value;
    });
    
    return snapshot;
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary(): {
    overall_rating: PerformanceRating;
    metrics: Array<{
      name: string;
      value: number;
      rating: PerformanceRating;
      threshold_good: number;
      threshold_poor: number;
    }>;
  } {
    const metrics: Array<{
      name: string;
      value: number;
      rating: PerformanceRating;
      threshold_good: number;
      threshold_poor: number;
    }> = [];

    let poorCount = 0;
    let totalCount = 0;

    // Process Web Vitals
    this.vitalsData.forEach((metric) => {
      if (metric.name in PERFORMANCE_THRESHOLDS) {
        const metricName = metric.name as VitalMetric;
        const rating = this.getRating(metricName, metric.value);
        const thresholds = PERFORMANCE_THRESHOLDS[metricName];
        
        metrics.push({
          name: metric.name,
          value: metric.value,
          rating,
          threshold_good: thresholds.good,
          threshold_poor: thresholds.needs_improvement
        });

        if (rating === 'poor') poorCount++;
        totalCount++;
      }
    });

    // Determine overall rating
    const overallRating: PerformanceRating = 
      poorCount === 0 ? 'good' :
      poorCount / totalCount < 0.5 ? 'needs-improvement' : 
      'poor';

    return {
      overall_rating: overallRating,
      metrics
    };
  }
}

// Export singleton instance
export const webVitals = WebVitalsTracker.getInstance();

/**
 * React hook for tracking component performance
 */
export function usePerformanceTracking(componentName: string) {
  const [renderStart] = React.useState(() => performance.now());

  React.useEffect(() => {
    const renderTime = performance.now() - renderStart;
    PerformanceMonitor.trackComponentRender(componentName, renderTime);
  }, [componentName, renderStart]);

  return {
    trackCustomMetric: webVitals.trackCustomMetric.bind(webVitals),
    getVitalsSnapshot: webVitals.getVitalsSnapshot.bind(webVitals)
  };
}

/**
 * API performance tracking
 */
export function trackAPIPerformance(
  url: string, 
  method: string, 
  startTime: number, 
  status: number
): void {
  const duration = performance.now() - startTime;
  
  // Track in Sentry
  PerformanceMonitor.trackAPIPerformance(url, method, duration, status);
  
  // Track in analytics
  const rating = duration <= PERFORMANCE_THRESHOLDS.api_response.good ? 'good' :
                duration <= PERFORMANCE_THRESHOLDS.api_response.needs_improvement ? 'needs-improvement' :
                'poor';

  analytics.trackEvent('Page Load Performance', {
    page_type: `api_${rating}`,
    load_time: Math.round(duration),
    cls: 0,
    fid: 0,
    lcp: 0
  });
}

/**
 * Form submission performance tracking
 */
export function trackFormPerformance(
  formType: string, 
  startTime: number, 
  success: boolean
): void {
  const duration = performance.now() - startTime;
  
  // Track in analytics
  analytics.trackEvent('Page Load Performance', {
    page_type: `form_${success ? 'success' : 'error'}`,
    load_time: Math.round(duration),
    cls: 0,
    fid: 0,
    lcp: 0
  });

  // Track slow form submissions
  if (duration > PERFORMANCE_THRESHOLDS.form_submission.needs_improvement) {
    PerformanceMonitor.trackPerformanceIssue(
      'form_submission_slow',
      duration,
      PERFORMANCE_THRESHOLDS.form_submission.needs_improvement
    );
  }
}

/**
 * Initialize all performance tracking
 */
export function initPerformanceTracking(): void {
  // Initialize Web Vitals
  webVitals.init();
  
  // Track initial page load
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      webVitals.trackCustomMetric('page_load', performance.now());
    });
  }
}

// Type definitions for React (if not already imported)
declare global {
  namespace React {
    function useState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
    function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  }
}
