/**
 * Analytics provider component for Cedar Ridge
 * Initializes all tracking systems and provides consent management
 */

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { analytics, analyticsConsent } from '@/lib/analytics/plausible';
import { initSentryClient } from '@/lib/monitoring/sentry';
import { initPerformanceTracking } from '@/lib/monitoring/vitals';

interface AnalyticsContextType {
  isInitialized: boolean;
  hasConsent: boolean;
  grantConsent: () => void;
  revokeConsent: () => void;
  trackEvent: typeof analytics.trackEvent;
}

const AnalyticsContext = createContext<AnalyticsContextType | null>(null);

interface AnalyticsProviderProps {
  children: React.ReactNode;
  enableInDevelopment?: boolean;
}

/**
 * Analytics provider component
 */
export function AnalyticsProvider({ 
  children, 
  enableInDevelopment = false 
}: AnalyticsProviderProps) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    // Skip in development unless explicitly enabled
    if (process.env.NODE_ENV === 'development' && !enableInDevelopment) {
      console.log('📊 Analytics disabled in development');
      return;
    }

    // Check for existing consent
    const existingConsent = analyticsConsent.hasConsent();
    const explicitConsent = analyticsConsent.hasExplicitConsent();
    
    setHasConsent(existingConsent);

    // Auto-initialize if user has previously consented
    if (existingConsent) {
      initializeAnalytics();
    } else if (!explicitConsent) {
      // Show consent banner for new users
      showConsentBanner();
    }
  }, [enableInDevelopment]);

  const initializeAnalytics = async () => {
    try {
      // Initialize all tracking systems
      await Promise.all([
        analytics.init(),
        initSentryClient(),
        initPerformanceTracking()
      ]);

      setIsInitialized(true);
      console.log('📊 All analytics systems initialized');
    } catch (error) {
      console.error('Failed to initialize analytics:', error);
    }
  };

  const grantConsent = () => {
    analyticsConsent.setExplicitConsent(true);
    setHasConsent(true);
    initializeAnalytics();
    hideConsentBanner();
  };

  const revokeConsent = () => {
    analyticsConsent.setExplicitConsent(false);
    setHasConsent(false);
    setIsInitialized(false);
    hideConsentBanner();
  };

  const showConsentBanner = () => {
    // Create and show consent banner
    const banner = document.createElement('div');
    banner.id = 'analytics-consent-banner';
    banner.innerHTML = `
      <div style="
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: #2A4C28;
        color: white;
        padding: 16px;
        z-index: 1000;
        box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
        font-family: system-ui, sans-serif;
      ">
        <div style="max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
          <div style="flex: 1; min-width: 300px;">
            <p style="margin: 0; font-size: 14px; line-height: 1.4;">
              We use privacy-friendly analytics to improve your experience. No personal data is collected or stored.
              <a href="/privacy" style="color: #B86F50; text-decoration: underline;" target="_blank">Learn more</a>
            </p>
          </div>
          <div style="display: flex; gap: 12px; flex-shrink: 0;">
            <button onclick="window.revokeAnalyticsConsent()" style="
              background: transparent;
              border: 1px solid white;
              color: white;
              padding: 8px 16px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 14px;
            ">
              Decline
            </button>
            <button onclick="window.grantAnalyticsConsent()" style="
              background: #B86F50;
              border: 1px solid #B86F50;
              color: white;
              padding: 8px 16px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 14px;
            ">
              Accept
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(banner);

    // Add global functions for consent actions
    (window as any).grantAnalyticsConsent = grantConsent;
    (window as any).revokeAnalyticsConsent = revokeConsent;
  };

  const hideConsentBanner = () => {
    const banner = document.getElementById('analytics-consent-banner');
    if (banner) {
      banner.remove();
    }
    
    // Clean up global functions
    delete (window as any).grantAnalyticsConsent;
    delete (window as any).revokeAnalyticsConsent;
  };

  const contextValue: AnalyticsContextType = {
    isInitialized,
    hasConsent,
    grantConsent,
    revokeConsent,
    trackEvent: analytics.trackEvent.bind(analytics)
  };

  return (
    <AnalyticsContext.Provider value={contextValue}>
      {children}
    </AnalyticsContext.Provider>
  );
}

/**
 * Hook to use analytics context
 */
export function useAnalytics(): AnalyticsContextType {
  const context = useContext(AnalyticsContext);
  
  if (!context) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  
  return context;
}

/**
 * HOC for tracking page views
 */
export function withAnalytics<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  pageType: string
) {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';
  
  const WithAnalyticsComponent = (props: P) => {
    const { trackEvent, isInitialized } = useAnalytics();

    useEffect(() => {
      if (isInitialized) {
        // Track page view
        analytics.trackPageview();
        
        // Track page type for segmentation
        trackEvent('Page Load Performance', {
          page_type: pageType,
          load_time: performance.now(),
          cls: 0,
          fid: 0,
          lcp: 0
        });
      }
    }, [isInitialized, trackEvent]);

    return <WrappedComponent {...props} />;
  };

  WithAnalyticsComponent.displayName = `withAnalytics(${displayName})`;
  
  return WithAnalyticsComponent;
}

/**
 * Component for tracking specific interactions
 */
interface TrackingWrapperProps {
  children: React.ReactNode;
  eventName: string;
  eventProps?: Record<string, string | number | boolean>;
  triggerOn?: 'click' | 'mouseenter' | 'focus' | 'view';
}

export function TrackingWrapper({ 
  children, 
  eventName, 
  eventProps = {},
  triggerOn = 'click'
}: TrackingWrapperProps) {
  const { trackEvent, isInitialized } = useAnalytics();
  const elementRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isInitialized || !elementRef.current) return;

    const element = elementRef.current;

    const handleInteraction = () => {
      trackEvent(eventName as any, eventProps);
    };

    // Setup intersection observer for 'view' trigger
    if (triggerOn === 'view') {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            handleInteraction();
            observer.disconnect();
          }
        },
        { threshold: 0.5 }
      );

      observer.observe(element);

      return () => observer.disconnect();
    } else {
      // Setup event listener for other triggers
      element.addEventListener(triggerOn, handleInteraction);

      return () => {
        element.removeEventListener(triggerOn, handleInteraction);
      };
    }
  }, [isInitialized, eventName, eventProps, triggerOn, trackEvent]);

  return (
    <div ref={elementRef} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}

/**
 * Analytics consent banner component
 */
export function AnalyticsConsentBanner() {
  const { hasConsent, grantConsent, revokeConsent } = useAnalytics();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Show banner if consent hasn't been explicitly set
    const explicitConsent = analyticsConsent.hasExplicitConsent();
    setShowBanner(!explicitConsent);
  }, []);

  const handleAccept = () => {
    grantConsent();
    setShowBanner(false);
  };

  const handleDecline = () => {
    revokeConsent();
    setShowBanner(false);
  };

  if (!showBanner || hasConsent) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-cr-forest text-white p-4 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
        <div className="flex-1 min-w-80">
          <p className="text-sm leading-relaxed mb-0">
            We use privacy-friendly analytics to improve your experience. 
            No personal data is collected or stored.{' '}
            <a 
              href="/privacy" 
              className="text-cr-copper underline hover:text-cr-copper-light"
              target="_blank"
              rel="noopener noreferrer"
            >
              Learn more
            </a>
          </p>
        </div>
        <div className="flex gap-3 flex-shrink-0">
          <button
            onClick={handleDecline}
            className="px-4 py-2 border border-white text-white bg-transparent rounded hover:bg-white hover:text-cr-forest transition-colors text-sm"
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-2 bg-cr-copper text-white rounded hover:bg-cr-copper-dark transition-colors text-sm"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Analytics status indicator for admin/dev use
 */
export function AnalyticsStatus() {
  const { isInitialized, hasConsent } = useAnalytics();

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 bg-black/80 text-white text-xs p-2 rounded z-50">
      <div>Analytics: {isInitialized ? '✅' : '❌'}</div>
      <div>Consent: {hasConsent ? '✅' : '❌'}</div>
    </div>
  );
}
