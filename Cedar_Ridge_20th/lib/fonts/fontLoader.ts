/**
 * Font loading utilities with performance optimization
 * Handles progressive enhancement and fallback strategies
 */

// Font loading states
export type FontLoadingState = 'loading' | 'loaded' | 'error' | 'timeout';

// Font configuration
export interface FontConfig {
  family: string;
  weight?: string;
  style?: string;
  display?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  timeout?: number;
}

// Default font configurations
export const FONT_CONFIGS: Record<string, FontConfig> = {
  inter: {
    family: 'Inter',
    weight: '100 900',
    style: 'normal',
    display: 'swap',
    timeout: 3000
  },
  system: {
    family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    display: 'fallback',
    timeout: 1000
  }
};

// Font loading manager
class FontLoader {
  private loadedFonts = new Set<string>();
  private loadingPromises = new Map<string, Promise<void>>();
  private observers = new Set<(state: FontLoadingState, fontFamily: string) => void>();

  /**
   * Load a font with timeout and fallback handling
   */
  async loadFont(config: FontConfig): Promise<FontLoadingState> {
    const { family, weight = '400', style = 'normal', timeout = 3000 } = config;
    const fontKey = `${family}-${weight}-${style}`;

    // Return if already loaded
    if (this.loadedFonts.has(fontKey)) {
      return 'loaded';
    }

    // Return existing promise if already loading
    if (this.loadingPromises.has(fontKey)) {
      try {
        await this.loadingPromises.get(fontKey);
        return 'loaded';
      } catch {
        return 'error';
      }
    }

    // Create new loading promise
    const loadingPromise = this.createLoadingPromise(family, weight, style, timeout);
    this.loadingPromises.set(fontKey, loadingPromise);

    try {
      await loadingPromise;
      this.loadedFonts.add(fontKey);
      this.notifyObservers('loaded', family);
      return 'loaded';
    } catch (error) {
      this.notifyObservers('error', family);
      return error instanceof Error && error.message === 'timeout' ? 'timeout' : 'error';
    } finally {
      this.loadingPromises.delete(fontKey);
    }
  }

  /**
   * Create font loading promise with timeout
   */
  private createLoadingPromise(
    family: string,
    weight: string,
    style: string,
    timeout: number
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if FontFace API is supported
      if (!('FontFace' in window)) {
        // Fallback for older browsers
        this.loadFontWithFallback(family, weight, style, resolve, reject);
        return;
      }

      try {
        // Create FontFace instance
        const fontFace = new FontFace(
          family,
          `url('/fonts/${family.toLowerCase()}-var.woff2') format('woff2-variations')`,
          { weight, style, display: 'swap' }
        );

        // Set up timeout
        const timeoutId = setTimeout(() => {
          reject(new Error('timeout'));
        }, timeout);

        // Load the font
        fontFace.load()
          .then(() => {
            clearTimeout(timeoutId);
            // Add to document fonts
            document.fonts.add(fontFace);
            resolve();
          })
          .catch((error) => {
            clearTimeout(timeoutId);
            reject(error);
          });

      } catch (error) {
        // Fallback if FontFace constructor fails
        this.loadFontWithFallback(family, weight, style, resolve, reject);
      }
    });
  }

  /**
   * Fallback font loading for browsers without FontFace API
   */
  private loadFontWithFallback(
    family: string,
    weight: string,
    style: string,
    resolve: () => void,
    reject: (error: Error) => void
  ) {
    // Create a test element to detect font loading
    const testElement = document.createElement('div');
    testElement.style.fontFamily = `${family}, monospace`;
    testElement.style.fontSize = '100px';
    testElement.style.width = 'auto';
    testElement.style.height = 'auto';
    testElement.style.position = 'absolute';
    testElement.style.visibility = 'hidden';
    testElement.style.top = '-999px';
    testElement.style.left = '-999px';
    testElement.textContent = 'mmmmmmmmmmlli'; // Characters with distinct widths
    
    document.body.appendChild(testElement);
    
    const fallbackWidth = testElement.offsetWidth;
    
    // Update font family to trigger loading
    testElement.style.fontFamily = family;
    
    let attempts = 0;
    const maxAttempts = 30; // 3 seconds with 100ms intervals
    
    const checkLoaded = () => {
      attempts++;
      
      if (testElement.offsetWidth !== fallbackWidth) {
        // Font has loaded
        document.body.removeChild(testElement);
        resolve();
      } else if (attempts >= maxAttempts) {
        // Timeout
        document.body.removeChild(testElement);
        reject(new Error('timeout'));
      } else {
        // Continue checking
        setTimeout(checkLoaded, 100);
      }
    };
    
    checkLoaded();
  }

  /**
   * Preload critical fonts
   */
  async preloadCriticalFonts(): Promise<void> {
    const criticalFonts = [FONT_CONFIGS.inter];
    
    const preloadPromises = criticalFonts.map(config => 
      this.loadFont(config).catch(() => 'error')
    );
    
    await Promise.allSettled(preloadPromises);
  }

  /**
   * Add observer for font loading events
   */
  addObserver(callback: (state: FontLoadingState, fontFamily: string) => void) {
    this.observers.add(callback);
  }

  /**
   * Remove observer
   */
  removeObserver(callback: (state: FontLoadingState, fontFamily: string) => void) {
    this.observers.delete(callback);
  }

  /**
   * Notify all observers
   */
  private notifyObservers(state: FontLoadingState, fontFamily: string) {
    this.observers.forEach(callback => {
      try {
        callback(state, fontFamily);
      } catch (error) {
        console.error('Font observer error:', error);
      }
    });
  }

  /**
   * Get loading state for a font
   */
  getFontState(family: string, weight = '400', style = 'normal'): FontLoadingState {
    const fontKey = `${family}-${weight}-${style}`;
    
    if (this.loadedFonts.has(fontKey)) {
      return 'loaded';
    }
    
    if (this.loadingPromises.has(fontKey)) {
      return 'loading';
    }
    
    return 'loading'; // Default state
  }
}

// Global font loader instance
export const fontLoader = new FontLoader();

/**
 * React hook for font loading
 */
import { useState, useEffect } from 'react';

export function useFontLoader(fontFamily: string): FontLoadingState {
  const [state, setState] = useState<FontLoadingState>('loading');

  useEffect(() => {
    const config = FONT_CONFIGS[fontFamily.toLowerCase()];
    if (!config) {
      setState('error');
      return;
    }

    // Set up observer
    const observer = (newState: FontLoadingState, family: string) => {
      if (family === config.family) {
        setState(newState);
      }
    };

    fontLoader.addObserver(observer);

    // Start loading
    fontLoader.loadFont(config).then(setState);

    // Cleanup
    return () => {
      fontLoader.removeObserver(observer);
    };
  }, [fontFamily]);

  return state;
}

/**
 * Font loading CSS class helper
 */
export function getFontLoadingClass(state: FontLoadingState): string {
  switch (state) {
    case 'loading':
      return 'font-loading';
    case 'loaded':
      return 'font-loaded';
    case 'error':
    case 'timeout':
      return 'font-fallback';
    default:
      return 'font-loading';
  }
}

/**
 * Initialize font loading for the application
 */
export async function initializeFonts(): Promise<void> {
  try {
    // Update document class to indicate font loading
    document.documentElement.classList.add('fonts-loading');
    
    // Preload critical fonts
    await fontLoader.preloadCriticalFonts();
    
    // Update document class to indicate fonts loaded
    document.documentElement.classList.remove('fonts-loading');
    document.documentElement.classList.add('fonts-loaded');
    
    console.log('✅ Critical fonts loaded successfully');
  } catch (error) {
    console.warn('⚠️ Font loading failed, using fallbacks:', error);
    document.documentElement.classList.remove('fonts-loading');
    document.documentElement.classList.add('fonts-fallback');
  }
}

/**
 * Check if fonts are supported
 */
export function isFontSupported(): boolean {
  return typeof window !== 'undefined' && (
    'FontFace' in window || 
    'fonts' in document
  );
}

/**
 * Get optimal font stack for current environment
 */
export function getOptimalFontStack(): string {
  const hasWebFontSupport = isFontSupported();
  const prefersReducedData = typeof navigator !== 'undefined' && 
    'connection' in navigator && 
    (navigator as any).connection?.saveData;

  if (!hasWebFontSupport || prefersReducedData) {
    // Use system fonts for better performance
    return FONT_CONFIGS.system.family;
  }

  // Use web fonts with fallbacks
  return `${FONT_CONFIGS.inter.family}, ${FONT_CONFIGS.system.family}`;
}

/**
 * Performance monitoring for font loading
 */
export function trackFontPerformance() {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') {
    return;
  }

  // Monitor font loading performance
  const observer = new PerformanceObserver((list) => {
    list.getEntries().forEach((entry) => {
      if (entry.entryType === 'resource' && 
          entry.name.includes('font') || 
          entry.name.includes('.woff')) {
        console.log(`🔤 Font loaded: ${entry.name} (${entry.duration.toFixed(2)}ms)`);
        
        if (entry.duration > 1000) {
          console.warn(`🐌 Slow font load: ${entry.name} took ${entry.duration.toFixed(2)}ms`);
        }
      }
    });
  });

  observer.observe({ entryTypes: ['resource'] });
}

/**
 * Font loading strategy for different connection types
 */
export function adaptFontLoadingStrategy() {
  if (typeof navigator === 'undefined' || !('connection' in navigator)) {
    return 'default';
  }

  const connection = (navigator as any).connection;
  
  if (connection.saveData) {
    return 'system-only'; // Use system fonts only
  }
  
  if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
    return 'critical-only'; // Load only critical fonts
  }
  
  if (connection.effectiveType === '3g') {
    return 'progressive'; // Progressive font loading
  }
  
  return 'full'; // Load all fonts
}
