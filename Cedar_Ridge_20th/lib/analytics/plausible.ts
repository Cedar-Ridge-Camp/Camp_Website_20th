/**
 * Privacy-friendly analytics with Plausible for Cedar Ridge
 * GDPR-compliant, no cookies, respects user privacy
 */

'use client';

// Plausible configuration
const PLAUSIBLE_CONFIG = {
  domain: process.env.NEXT_PUBLIC_SITE_URL?.replace('https://', '') || 'cedarridge.com',
  apiHost: 'https://plausible.io',
  trackLocalhost: process.env.NODE_ENV === 'development',
  enableAutoPageviews: true,
  enableAutoOutboundTracking: true
};

// Custom event types for Cedar Ridge
export type PlausibleEvents = {
  // Form interactions
  'Contact Form Started': { form_type: string };
  'Contact Form Completed': { form_type: string; submission_method: string };
  'Contact Form Error': { form_type: string; error_type: string };
  'Newsletter Signup': { source: string };
  
  // Program interactions
  'Program Viewed': { program_name: string; program_type: string };
  'Program Inquiry': { program_name: string; age_group: string };
  'Registration Started': { program_name: string };
  'Registration Completed': { program_name: string; session: string };
  
  // Content engagement
  'Gallery Image Viewed': { category: string; image_name?: string };
  'Video Played': { video_title: string; duration?: number };
  'Blog Post Read': { post_title: string; reading_time?: number };
  'FAQ Expanded': { question: string };
  
  // Navigation
  'External Link Clicked': { url: string; context: string };
  'Download Started': { file_name: string; file_type: string };
  'Search Performed': { query: string; results_count?: number };
  
  // 20th Anniversary specific
  'Anniversary Story Viewed': { story_type: string };
  'Alumni Form Submitted': { graduation_year?: string };
  'Anniversary Event Interest': { event_type: string };
  
  // Performance tracking
  'Page Load Performance': { 
    page_type: string; 
    load_time: number; 
    cls: number; 
    fid: number; 
    lcp: number; 
  };
  'Error Encountered': { error_type: string; page: string };
};

// Plausible tracking class
export class PlausibleAnalytics {
  private static instance: PlausibleAnalytics;
  private isLoaded = false;
  private eventQueue: Array<{ name: string; props?: any }> = [];

  static getInstance(): PlausibleAnalytics {
    if (!PlausibleAnalytics.instance) {
      PlausibleAnalytics.instance = new PlausibleAnalytics();
    }
    return PlausibleAnalytics.instance;
  }

  /**
   * Initialize Plausible analytics
   */
  async init(): Promise<void> {
    // Skip in development unless explicitly enabled
    if (process.env.NODE_ENV === 'development' && !PLAUSIBLE_CONFIG.trackLocalhost) {
      console.log('📊 Plausible analytics disabled in development');
      return;
    }

    // Check if user has opted out of analytics
    if (this.hasUserOptedOut()) {
      console.log('📊 User has opted out of analytics');
      return;
    }

    try {
      // Load Plausible script
      await this.loadPlausibleScript();
      this.isLoaded = true;

      // Process queued events
      this.processEventQueue();

      // Setup automatic tracking
      this.setupAutoTracking();

      console.log('📊 Plausible analytics initialized');
    } catch (error) {
      console.error('Failed to initialize Plausible analytics:', error);
    }
  }

  /**
   * Track a custom event
   */
  trackEvent<K extends keyof PlausibleEvents>(
    eventName: K,
    props?: PlausibleEvents[K] & { [key: string]: string | number | boolean }
  ): void {
    if (!this.isLoaded) {
      // Queue event if not loaded yet
      this.eventQueue.push({ name: eventName as string, props });
      return;
    }

    if (this.hasUserOptedOut()) {
      return;
    }

    try {
      // Send to Plausible
      if (window.plausible) {
        window.plausible(eventName as string, { 
          props: props ? this.sanitizeProps(props) : undefined 
        });
      }

      // Log in development
      if (process.env.NODE_ENV === 'development') {
        console.log('📊 Event tracked:', eventName, props);
      }
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }

  /**
   * Track page view (usually automatic)
   */
  trackPageview(url?: string): void {
    if (!this.isLoaded || this.hasUserOptedOut()) {
      return;
    }

    try {
      if (window.plausible) {
        window.plausible('pageview', { u: url });
      }
    } catch (error) {
      console.error('Failed to track pageview:', error);
    }
  }

  /**
   * Check if user has opted out
   */
  private hasUserOptedOut(): boolean {
    if (typeof window === 'undefined') return false;
    
    // Check localStorage for opt-out flag
    return localStorage.getItem('plausible_ignore') === 'true' ||
           localStorage.getItem('analytics_opt_out') === 'true';
  }

  /**
   * Load Plausible script
   */
  private loadPlausibleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if already loaded
      if (window.plausible) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.async = true;
      script.defer = true;
      script.src = `${PLAUSIBLE_CONFIG.apiHost}/js/script.outbound-links.js`;
      script.setAttribute('data-domain', PLAUSIBLE_CONFIG.domain);
      
      // Enable local tracking if configured
      if (PLAUSIBLE_CONFIG.trackLocalhost) {
        script.setAttribute('data-include-localhost', 'true');
      }

      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Plausible script'));

      document.head.appendChild(script);
    });
  }

  /**
   * Process queued events
   */
  private processEventQueue(): void {
    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift();
      if (event) {
        this.trackEvent(event.name as any, event.props);
      }
    }
  }

  /**
   * Setup automatic tracking for common interactions
   */
  private setupAutoTracking(): void {
    // Track external links (Plausible handles this automatically with outbound-links.js)
    
    // Track file downloads
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLAnchorElement;
      if (target.tagName === 'A' && target.href) {
        const url = new URL(target.href, window.location.origin);
        const pathname = url.pathname.toLowerCase();
        
        // Check for download file extensions
        const downloadExtensions = ['.pdf', '.doc', '.docx', '.zip', '.jpg', '.png', '.gif', '.mp4', '.mp3'];
        const isDownload = downloadExtensions.some(ext => pathname.endsWith(ext));
        
        if (isDownload) {
          const fileName = pathname.split('/').pop() || 'unknown';
          const fileType = fileName.split('.').pop() || 'unknown';
          
          this.trackEvent('Download Started', {
            file_name: fileName,
            file_type: fileType
          });
        }
      }
    });

    // Track form interactions
    document.addEventListener('submit', (event) => {
      const form = event.target as HTMLFormElement;
      const formType = form.getAttribute('data-form-type') || 
                      form.id || 
                      form.className.includes('contact') ? 'contact' : 'unknown';
      
      this.trackEvent('Contact Form Completed', {
        form_type: formType,
        submission_method: 'form_submit'
      });
    });

    // Track video plays
    document.addEventListener('play', (event) => {
      const video = event.target as HTMLVideoElement;
      const title = video.getAttribute('data-title') || 
                   video.title || 
                   video.src.split('/').pop() || 
                   'unknown';
      
      this.trackEvent('Video Played', {
        video_title: title,
        duration: video.duration || undefined
      });
    }, true);
  }

  /**
   * Sanitize event properties
   */
  private sanitizeProps(props: any): Record<string, string | number | boolean> {
    const sanitized: Record<string, string | number | boolean> = {};
    
    for (const [key, value] of Object.entries(props)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        // Truncate long strings
        sanitized[key] = typeof value === 'string' && value.length > 100 
          ? value.substring(0, 100) + '...' 
          : value;
      }
    }
    
    return sanitized;
  }
}

// Global Plausible interface
declare global {
  interface Window {
    plausible?: (
      event: string, 
      options?: { 
        props?: Record<string, string | number | boolean>;
        u?: string;
        callback?: () => void;
      }
    ) => void;
  }
}

// Export singleton instance
export const analytics = PlausibleAnalytics.getInstance();

/**
 * React hook for analytics
 */
export function useAnalytics() {
  return {
    trackEvent: analytics.trackEvent.bind(analytics),
    trackPageview: analytics.trackPageview.bind(analytics)
  };
}

/**
 * Higher-order component for tracking page views
 */
export function withPageTracking<T extends object>(
  Component: React.ComponentType<T>,
  pageType: string
) {
  return function TrackedComponent(props: T) {
    React.useEffect(() => {
      analytics.trackPageview();
      
      // Track page type for segmentation
      analytics.trackEvent('Page Load Performance', {
        page_type: pageType,
        load_time: performance.now(),
        cls: 0, // Will be updated by vitals tracking
        fid: 0, // Will be updated by vitals tracking
        lcp: 0  // Will be updated by vitals tracking
      });
    }, []);

    return React.createElement(Component, props);
  };
}

/**
 * Utility functions for common Cedar Ridge events
 */
export const trackCedarRidgeEvents = {
  programView: (programName: string, programType: string) => {
    analytics.trackEvent('Program Viewed', { program_name: programName, program_type: programType });
  },
  
  contactFormStart: (formType: string = 'contact') => {
    analytics.trackEvent('Contact Form Started', { form_type: formType });
  },
  
  contactFormComplete: (formType: string = 'contact') => {
    analytics.trackEvent('Contact Form Completed', { 
      form_type: formType, 
      submission_method: 'ajax' 
    });
  },
  
  contactFormError: (formType: string = 'contact', errorType: string) => {
    analytics.trackEvent('Contact Form Error', { form_type: formType, error_type: errorType });
  },
  
  galleryImageView: (category: string, imageName?: string) => {
    analytics.trackEvent('Gallery Image Viewed', { category, image_name: imageName });
  },
  
  anniversaryStoryView: (storyType: string) => {
    analytics.trackEvent('Anniversary Story Viewed', { story_type: storyType });
  },
  
  newsletterSignup: (source: string) => {
    analytics.trackEvent('Newsletter Signup', { source });
  },
  
  externalLinkClick: (url: string, context: string) => {
    analytics.trackEvent('External Link Clicked', { url, context });
  }
};

/**
 * Analytics consent management
 */
export const analyticsConsent = {
  /**
   * Grant analytics consent
   */
  grant(): void {
    localStorage.removeItem('analytics_opt_out');
    localStorage.removeItem('plausible_ignore');
    
    // Initialize analytics if not already done
    analytics.init();
  },

  /**
   * Revoke analytics consent
   */
  revoke(): void {
    localStorage.setItem('analytics_opt_out', 'true');
    localStorage.setItem('plausible_ignore', 'true');
  },

  /**
   * Check if user has granted consent
   */
  hasConsent(): boolean {
    if (typeof window === 'undefined') return false;
    
    return localStorage.getItem('analytics_opt_out') !== 'true' &&
           localStorage.getItem('plausible_ignore') !== 'true';
  },

  /**
   * Check if consent has been explicitly set
   */
  hasExplicitConsent(): boolean {
    if (typeof window === 'undefined') return false;
    
    return localStorage.getItem('analytics_consent_set') === 'true';
  },

  /**
   * Set explicit consent
   */
  setExplicitConsent(granted: boolean): void {
    localStorage.setItem('analytics_consent_set', 'true');
    
    if (granted) {
      this.grant();
    } else {
      this.revoke();
    }
  }
};
