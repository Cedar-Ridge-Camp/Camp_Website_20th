/**
 * Focus management utilities for accessibility
 * Handles focus order, focus trapping, and restoration
 */
'use client';

import { useEffect, useRef, ReactNode } from 'react';

/**
 * Focus manager for route changes
 * Moves focus to main content when page changes
 */
export function FocusManager() {
  useEffect(() => {
    // Focus main content on route change
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.focus();
    }
  }, []);

  return null; // This component doesn't render anything
}

/**
 * Focus trap for modals and dialogs
 * Keeps focus within the specified container
 */
interface FocusTrapProps {
  children: ReactNode;
  isActive: boolean;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement>;
  finalFocusRef?: React.RefObject<HTMLElement>;
}

export function FocusTrap({ 
  children, 
  isActive, 
  className = '',
  initialFocusRef,
  finalFocusRef
}: FocusTrapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isActive) return;

    // Store the previously focused element
    previousFocusRef.current = document.activeElement as HTMLElement;

    // Focus the initial element or first focusable element
    if (initialFocusRef?.current) {
      initialFocusRef.current.focus();
    } else {
      const firstFocusable = getFocusableElements(containerRef.current)[0];
      firstFocusable?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements(containerRef.current);
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab: if focused on first element, move to last
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab: if focused on last element, move to first
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      
      // Restore focus to the element that was focused before the trap
      if (finalFocusRef?.current) {
        finalFocusRef.current.focus();
      } else if (previousFocusRef.current) {
        previousFocusRef.current.focus();
      }
    };
  }, [isActive, initialFocusRef, finalFocusRef]);

  if (!isActive) return <>{children}</>;

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

/**
 * Get all focusable elements within a container
 */
function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];

  const focusableSelectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]'
  ].join(', ');

  return Array.from(container.querySelectorAll(focusableSelectors))
    .filter((element) => {
      // Filter out hidden elements
      const el = element as HTMLElement;
      return el.offsetWidth > 0 && el.offsetHeight > 0 && !el.hidden;
    }) as HTMLElement[];
}

/**
 * Focus restoration hook
 * Saves and restores focus for temporary UI changes
 */
export function useFocusRestore() {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const saveFocus = () => {
    previousFocusRef.current = document.activeElement as HTMLElement;
  };

  const restoreFocus = () => {
    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  };

  return { saveFocus, restoreFocus };
}

/**
 * Programmatic focus management for dynamic content
 */
export function useFocusManagement() {
  const focusFirst = (container: HTMLElement | null) => {
    if (!container) return;
    const focusableElements = getFocusableElements(container);
    focusableElements[0]?.focus();
  };

  const focusLast = (container: HTMLElement | null) => {
    if (!container) return;
    const focusableElements = getFocusableElements(container);
    focusableElements[focusableElements.length - 1]?.focus();
  };

  const focusByIndex = (container: HTMLElement | null, index: number) => {
    if (!container) return;
    const focusableElements = getFocusableElements(container);
    focusableElements[index]?.focus();
  };

  return { focusFirst, focusLast, focusByIndex, getFocusableElements };
}

/**
 * Keyboard navigation helper for custom components
 */
export function useKeyboardNavigation(
  containerRef: React.RefObject<HTMLElement>,
  options: {
    direction?: 'horizontal' | 'vertical' | 'both';
    loop?: boolean;
    selector?: string;
  } = {}
) {
  const { direction = 'both', loop = true, selector } = options;

  const handleKeyDown = (event: KeyboardEvent) => {
    const container = containerRef.current;
    if (!container) return;

    const elements = selector 
      ? Array.from(container.querySelectorAll(selector)) as HTMLElement[]
      : getFocusableElements(container);
    
    const currentIndex = elements.findIndex(el => el === document.activeElement);
    if (currentIndex === -1) return;

    let newIndex = currentIndex;

    switch (event.key) {
      case 'ArrowRight':
        if (direction === 'horizontal' || direction === 'both') {
          event.preventDefault();
          newIndex = currentIndex + 1;
          if (newIndex >= elements.length) {
            newIndex = loop ? 0 : elements.length - 1;
          }
        }
        break;
        
      case 'ArrowLeft':
        if (direction === 'horizontal' || direction === 'both') {
          event.preventDefault();
          newIndex = currentIndex - 1;
          if (newIndex < 0) {
            newIndex = loop ? elements.length - 1 : 0;
          }
        }
        break;
        
      case 'ArrowDown':
        if (direction === 'vertical' || direction === 'both') {
          event.preventDefault();
          newIndex = currentIndex + 1;
          if (newIndex >= elements.length) {
            newIndex = loop ? 0 : elements.length - 1;
          }
        }
        break;
        
      case 'ArrowUp':
        if (direction === 'vertical' || direction === 'both') {
          event.preventDefault();
          newIndex = currentIndex - 1;
          if (newIndex < 0) {
            newIndex = loop ? elements.length - 1 : 0;
          }
        }
        break;
        
      case 'Home':
        event.preventDefault();
        newIndex = 0;
        break;
        
      case 'End':
        event.preventDefault();
        newIndex = elements.length - 1;
        break;
    }

    if (newIndex !== currentIndex) {
      elements[newIndex]?.focus();
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, []);
}
