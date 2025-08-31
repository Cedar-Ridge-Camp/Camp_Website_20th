/**
 * Motion provider for Framer Motion configuration
 * Handles global motion settings and feature detection
 */
'use client';

import { ReactNode, createContext, useContext } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface MotionContextType {
  shouldAnimate: boolean;
  prefersReducedMotion: boolean;
}

const MotionContext = createContext<MotionContextType>({
  shouldAnimate: true,
  prefersReducedMotion: false
});

interface MotionProviderProps {
  children: ReactNode;
  forceNoMotion?: boolean;
}

/**
 * Global motion provider
 * Wraps the app to provide motion context to all components
 */
export function MotionProvider({ 
  children, 
  forceNoMotion = false 
}: MotionProviderProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion && !forceNoMotion;

  const contextValue: MotionContextType = {
    shouldAnimate,
    prefersReducedMotion: prefersReducedMotion || forceNoMotion
  };

  return (
    <MotionContext.Provider value={contextValue}>
      {children}
    </MotionContext.Provider>
  );
}

/**
 * Hook to access motion context
 */
export function useMotionContext() {
  const context = useContext(MotionContext);
  if (!context) {
    throw new Error('useMotionContext must be used within a MotionProvider');
  }
  return context;
}

/**
 * Higher-order component to conditionally render motion variants
 */
interface ConditionalMotionProps {
  children: ReactNode;
  fallback?: ReactNode;
  loading?: ReactNode;
}

export function ConditionalMotion({ 
  children, 
  fallback,
  loading = null 
}: ConditionalMotionProps) {
  const { shouldAnimate } = useMotionContext();

  // Show fallback if motion is disabled
  if (!shouldAnimate && fallback) {
    return <>{fallback}</>;
  }

  // Show loading state while motion components load
  if (shouldAnimate && loading) {
    return (
      <>
        {loading}
        {children}
      </>
    );
  }

  return <>{children}</>;
}
