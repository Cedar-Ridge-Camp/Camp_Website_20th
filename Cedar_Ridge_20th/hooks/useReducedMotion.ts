/**
 * React hook to detect user's motion preference
 * Respects prefers-reduced-motion for accessibility
 */
import { useState, useEffect } from 'react';

export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    // Create media query for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    // Set initial value
    setPrefersReducedMotion(mediaQuery.matches);

    // Create handler for media query changes
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    // Add listener for changes
    mediaQuery.addEventListener('change', handleChange);

    // Cleanup listener on unmount
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
}

/**
 * Higher-order component to conditionally render motion
 * Usage: <NoMotion fallback={<StaticComponent />}><AnimatedComponent /></NoMotion>
 */
import { ReactNode } from 'react';

interface NoMotionProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function NoMotion({ children, fallback }: NoMotionProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (prefersReducedMotion && fallback) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
}

/**
 * Hook that returns motion-safe animation props
 * Automatically returns empty object if user prefers reduced motion
 */
export function useMotionSafe<T extends Record<string, any>>(
  motionProps: T
): T | {} {
  const prefersReducedMotion = useReducedMotion();
  
  return prefersReducedMotion ? {} : motionProps;
}
