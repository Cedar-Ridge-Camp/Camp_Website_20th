/**
 * Custom hook for scroll-based reveal animations
 * Uses IntersectionObserver for performance
 */
import { useEffect, useRef, useState } from 'react';

interface UseScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

export function useScrollReveal(options: UseScrollRevealOptions = {}) {
  const {
    threshold = 0.1,
    rootMargin = '0px 0px -50px 0px', // Trigger slightly before element enters viewport
    triggerOnce = true
  } = options;

  const elementRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Check if IntersectionObserver is supported
    if (!window.IntersectionObserver) {
      // Fallback: show immediately if no support
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          
          // Unobserve if triggerOnce is true
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      {
        threshold,
        rootMargin
      }
    );

    observer.observe(element);

    // Cleanup observer on unmount
    return () => {
      observer.unobserve(element);
      observer.disconnect();
    };
  }, [threshold, rootMargin, triggerOnce]);

  return { elementRef, isVisible };
}

/**
 * Hook for staggered scroll reveals (like timeline steps)
 * Returns array of visibility states for multiple elements
 */
export function useStaggeredScrollReveal(
  count: number,
  delay: number = 100,
  options: UseScrollRevealOptions = {}
) {
  const [visibleItems, setVisibleItems] = useState<boolean[]>(
    new Array(count).fill(false)
  );
  const { elementRef, isVisible } = useScrollReveal(options);

  useEffect(() => {
    if (isVisible) {
      // Stagger the reveal of each item
      visibleItems.forEach((_, index) => {
        setTimeout(() => {
          setVisibleItems(prev => {
            const newState = [...prev];
            newState[index] = true;
            return newState;
          });
        }, index * delay);
      });
    } else if (!options.triggerOnce) {
      // Reset if not triggerOnce
      setVisibleItems(new Array(count).fill(false));
    }
  }, [isVisible, count, delay, options.triggerOnce]);

  return { elementRef, visibleItems };
}
