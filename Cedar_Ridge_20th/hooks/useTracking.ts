/**
 * Custom tracking hooks for Cedar Ridge
 * Provides easy-to-use tracking for forms, interactions, and user behavior
 */

'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useAnalytics } from '@/components/analytics/AnalyticsProvider';
import { trackCedarRidgeEvents } from '@/lib/analytics/plausible';
import { trackFormPerformance, trackAPIPerformance } from '@/lib/monitoring/vitals';
import { addBreadcrumb } from '@/lib/monitoring/sentry';

/**
 * Hook for tracking form interactions
 */
export function useFormTracking(formType: string) {
  const { trackEvent, isInitialized } = useAnalytics();
  const startTimeRef = useRef<number>(0);
  const interactionCountRef = useRef<number>(0);

  const trackFormStart = useCallback(() => {
    if (!isInitialized) return;
    
    startTimeRef.current = performance.now();
    interactionCountRef.current = 0;
    
    trackCedarRidgeEvents.contactFormStart(formType);
    addBreadcrumb(`Form started: ${formType}`, 'user_interaction');
  }, [formType, isInitialized]);

  const trackFormInteraction = useCallback((fieldName: string) => {
    if (!isInitialized) return;
    
    interactionCountRef.current++;
    addBreadcrumb(`Form field interaction: ${fieldName}`, 'user_interaction');
  }, [isInitialized]);

  const trackFormError = useCallback((errorType: string, fieldName?: string) => {
    if (!isInitialized) return;
    
    trackCedarRidgeEvents.contactFormError(formType, errorType);
    addBreadcrumb(
      `Form error: ${errorType} ${fieldName ? `in ${fieldName}` : ''}`, 
      'user_interaction'
    );
  }, [formType, isInitialized]);

  const trackFormSuccess = useCallback(() => {
    if (!isInitialized) return;
    
    const duration = performance.now() - startTimeRef.current;
    
    trackCedarRidgeEvents.contactFormComplete(formType);
    trackFormPerformance(formType, startTimeRef.current, true);
    
    // Track form completion metrics
    trackEvent('Contact Form Completed', {
      form_type: formType,
      submission_method: 'ajax',
      completion_time: Math.round(duration),
      interaction_count: interactionCountRef.current
    });

    addBreadcrumb(`Form completed successfully: ${formType}`, 'user_interaction');
  }, [formType, isInitialized, trackEvent]);

  const trackFormAbandonment = useCallback((lastField?: string) => {
    if (!isInitialized || startTimeRef.current === 0) return;
    
    const duration = performance.now() - startTimeRef.current;
    
    trackEvent('Contact Form Error', {
      form_type: formType,
      error_type: 'abandonment',
      last_field: lastField || 'unknown',
      time_spent: Math.round(duration),
      interaction_count: interactionCountRef.current
    });

    addBreadcrumb(`Form abandoned: ${formType}`, 'user_interaction');
  }, [formType, isInitialized, trackEvent]);

  return {
    trackFormStart,
    trackFormInteraction,
    trackFormError,
    trackFormSuccess,
    trackFormAbandonment
  };
}

/**
 * Hook for tracking page interactions
 */
export function usePageTracking(pageType: string) {
  const { trackEvent, isInitialized } = useAnalytics();
  const startTimeRef = useRef<number>(0);
  const scrollDepthRef = useRef<number>(0);
  const engagementEventsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!isInitialized) return;

    startTimeRef.current = performance.now();

    // Track scroll depth
    const handleScroll = () => {
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      );
      
      if (scrollPercent > scrollDepthRef.current) {
        scrollDepthRef.current = scrollPercent;
        
        // Track milestone scroll depths
        if (scrollPercent >= 25 && !engagementEventsRef.current.includes('scroll_25')) {
          engagementEventsRef.current.push('scroll_25');
          trackEvent('Page Load Performance', {
            page_type: `${pageType}_scroll_25`,
            load_time: 0,
            cls: 0,
            fid: 0,
            lcp: 0
          });
        }
        
        if (scrollPercent >= 50 && !engagementEventsRef.current.includes('scroll_50')) {
          engagementEventsRef.current.push('scroll_50');
          trackEvent('Page Load Performance', {
            page_type: `${pageType}_scroll_50`,
            load_time: 0,
            cls: 0,
            fid: 0,
            lcp: 0
          });
        }
        
        if (scrollPercent >= 75 && !engagementEventsRef.current.includes('scroll_75')) {
          engagementEventsRef.current.push('scroll_75');
          trackEvent('Page Load Performance', {
            page_type: `${pageType}_scroll_75`,
            load_time: 0,
            cls: 0,
            fid: 0,
            lcp: 0
          });
        }
      }
    };

    // Track time on page
    const handleBeforeUnload = () => {
      const timeOnPage = performance.now() - startTimeRef.current;
      
      trackEvent('Page Load Performance', {
        page_type: `${pageType}_time_on_page`,
        load_time: Math.round(timeOnPage),
        cls: 0,
        fid: 0,
        lcp: 0
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isInitialized, pageType, trackEvent]);

  const trackEngagement = useCallback((engagementType: string, details?: any) => {
    if (!isInitialized) return;
    
    engagementEventsRef.current.push(engagementType);
    
    trackEvent('Page Load Performance', {
      page_type: `${pageType}_${engagementType}`,
      load_time: details?.duration || 0,
      cls: 0,
      fid: 0,
      lcp: 0
    });

    addBreadcrumb(`Page engagement: ${engagementType}`, 'user_interaction', details);
  }, [isInitialized, pageType, trackEvent]);

  return {
    trackEngagement,
    getScrollDepth: () => scrollDepthRef.current,
    getTimeOnPage: () => performance.now() - startTimeRef.current,
    getEngagementEvents: () => [...engagementEventsRef.current]
  };
}

/**
 * Hook for tracking API requests
 */
export function useAPITracking() {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackAPIRequest = useCallback(async <T>(
    url: string,
    options: RequestInit = {},
    apiCall: () => Promise<T>
  ): Promise<T> => {
    if (!isInitialized) {
      return apiCall();
    }

    const startTime = performance.now();
    const method = options.method || 'GET';
    
    addBreadcrumb(`API request: ${method} ${url}`, 'http');

    try {
      const result = await apiCall();
      const duration = performance.now() - startTime;
      
      // Track successful API call
      trackAPIPerformance(url, method, startTime, 200);
      
      trackEvent('Page Load Performance', {
        page_type: 'api_success',
        load_time: Math.round(duration),
        cls: 0,
        fid: 0,
        lcp: 0
      });

      addBreadcrumb(
        `API success: ${method} ${url}`, 
        'http', 
        { duration: Math.round(duration) }
      );

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      const status = error instanceof Error && 'status' in error ? 
        (error as any).status : 500;
      
      // Track API error
      trackAPIPerformance(url, method, startTime, status);
      
      trackEvent('Error Encountered', {
        error_type: 'api_request',
        page: url
      });

      addBreadcrumb(
        `API error: ${method} ${url}`, 
        'http', 
        { 
          duration: Math.round(duration), 
          status,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      );

      throw error;
    }
  }, [isInitialized, trackEvent]);

  return { trackAPIRequest };
}

/**
 * Hook for tracking component interactions
 */
export function useComponentTracking(componentName: string) {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackComponentInteraction = useCallback((
    interactionType: string, 
    details?: Record<string, any>
  ) => {
    if (!isInitialized) return;
    
    trackEvent('Page Load Performance', {
      page_type: `component_${componentName}_${interactionType}`,
      load_time: 0,
      cls: 0,
      fid: 0,
      lcp: 0
    });

    addBreadcrumb(
      `Component interaction: ${componentName} - ${interactionType}`, 
      'user_interaction',
      details
    );
  }, [componentName, isInitialized, trackEvent]);

  const trackComponentView = useCallback((viewDuration?: number) => {
    if (!isInitialized) return;
    
    trackEvent('Page Load Performance', {
      page_type: `component_${componentName}_viewed`,
      load_time: viewDuration || 0,
      cls: 0,
      fid: 0,
      lcp: 0
    });
  }, [componentName, isInitialized, trackEvent]);

  return {
    trackComponentInteraction,
    trackComponentView
  };
}

/**
 * Hook for tracking program-specific interactions
 */
export function useProgramTracking() {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackProgramView = useCallback((programName: string, programType: string) => {
    if (!isInitialized) return;
    
    trackCedarRidgeEvents.programView(programName, programType);
    addBreadcrumb(`Program viewed: ${programName}`, 'navigation');
  }, [isInitialized]);

  const trackProgramInquiry = useCallback((programName: string, ageGroup: string) => {
    if (!isInitialized) return;
    
    trackEvent('Program Inquiry', {
      program_name: programName,
      age_group: ageGroup
    });

    addBreadcrumb(`Program inquiry: ${programName}`, 'user_interaction', { ageGroup });
  }, [isInitialized, trackEvent]);

  const trackRegistrationStart = useCallback((programName: string) => {
    if (!isInitialized) return;
    
    trackEvent('Registration Started', {
      program_name: programName
    });

    addBreadcrumb(`Registration started: ${programName}`, 'user_interaction');
  }, [isInitialized, trackEvent]);

  const trackRegistrationComplete = useCallback((programName: string, session: string) => {
    if (!isInitialized) return;
    
    trackEvent('Registration Completed', {
      program_name: programName,
      session
    });

    addBreadcrumb(`Registration completed: ${programName}`, 'user_interaction', { session });
  }, [isInitialized, trackEvent]);

  return {
    trackProgramView,
    trackProgramInquiry,
    trackRegistrationStart,
    trackRegistrationComplete
  };
}

/**
 * Hook for tracking gallery interactions
 */
export function useGalleryTracking() {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackImageView = useCallback((category: string, imageName?: string) => {
    if (!isInitialized) return;
    
    trackCedarRidgeEvents.galleryImageView(category, imageName);
    addBreadcrumb(`Gallery image viewed: ${category}`, 'user_interaction', { imageName });
  }, [isInitialized]);

  const trackImageDownload = useCallback((imageName: string, category: string) => {
    if (!isInitialized) return;
    
    trackEvent('Download Started', {
      file_name: imageName,
      file_type: 'image'
    });

    addBreadcrumb(`Image downloaded: ${imageName}`, 'user_interaction', { category });
  }, [isInitialized, trackEvent]);

  const trackImageShare = useCallback((imageName: string, platform: string) => {
    if (!isInitialized) return;
    
    trackEvent('External Link Clicked', {
      url: `share-${platform}`,
      context: 'gallery'
    });

    addBreadcrumb(`Image shared: ${imageName} to ${platform}`, 'user_interaction');
  }, [isInitialized, trackEvent]);

  return {
    trackImageView,
    trackImageDownload,
    trackImageShare
  };
}

/**
 * Hook for tracking 20th anniversary specific events
 */
export function useAnniversaryTracking() {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackStoryView = useCallback((storyType: string) => {
    if (!isInitialized) return;
    
    trackCedarRidgeEvents.anniversaryStoryView(storyType);
    addBreadcrumb(`Anniversary story viewed: ${storyType}`, 'user_interaction');
  }, [isInitialized]);

  const trackAlumniSubmission = useCallback((graduationYear?: string) => {
    if (!isInitialized) return;
    
    trackEvent('Alumni Form Submitted', {
      graduation_year: graduationYear || 'unknown'
    });

    addBreadcrumb('Alumni form submitted', 'user_interaction', { graduationYear });
  }, [isInitialized, trackEvent]);

  const trackEventInterest = useCallback((eventType: string) => {
    if (!isInitialized) return;
    
    trackEvent('Anniversary Event Interest', {
      event_type: eventType
    });

    addBreadcrumb(`Anniversary event interest: ${eventType}`, 'user_interaction');
  }, [isInitialized, trackEvent]);

  return {
    trackStoryView,
    trackAlumniSubmission,
    trackEventInterest
  };
}

/**
 * Hook for tracking search functionality
 */
export function useSearchTracking() {
  const { trackEvent, isInitialized } = useAnalytics();

  const trackSearch = useCallback((query: string, resultsCount?: number) => {
    if (!isInitialized) return;
    
    trackEvent('Search Performed', {
      query: query.toLowerCase().trim(),
      results_count: resultsCount || 0
    });

    addBreadcrumb(`Search performed: ${query}`, 'user_interaction', { resultsCount });
  }, [isInitialized, trackEvent]);

  const trackSearchResultClick = useCallback((query: string, resultPosition: number, resultUrl: string) => {
    if (!isInitialized) return;
    
    trackEvent('External Link Clicked', {
      url: resultUrl,
      context: 'search_result'
    });

    addBreadcrumb(
      `Search result clicked: position ${resultPosition}`, 
      'user_interaction', 
      { query, resultUrl }
    );
  }, [isInitialized, trackEvent]);

  return {
    trackSearch,
    trackSearchResultClick
  };
}
