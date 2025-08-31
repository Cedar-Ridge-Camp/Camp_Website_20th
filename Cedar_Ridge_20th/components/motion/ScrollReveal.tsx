/**
 * ScrollReveal component for fade-in animations on scroll
 * Performance optimized with IntersectionObserver
 */
import { ReactNode, HTMLAttributes } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ScrollRevealProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
  as?: keyof JSX.IntrinsicElements;
  delay?: number;
}

export function ScrollReveal({
  children,
  threshold = 0.1,
  rootMargin = '0px 0px -50px 0px',
  triggerOnce = true,
  as: Component = 'div',
  delay = 0,
  className = '',
  style,
  ...props
}: ScrollRevealProps) {
  const { elementRef, isVisible } = useScrollReveal({
    threshold,
    rootMargin,
    triggerOnce
  });
  
  const prefersReducedMotion = useReducedMotion();

  // If user prefers reduced motion, show immediately
  const shouldShow = prefersReducedMotion || isVisible;

  const combinedClassName = `scroll-reveal ${shouldShow ? 'is-visible' : ''} ${className}`.trim();

  const combinedStyle = {
    ...style,
    ...(delay > 0 && !prefersReducedMotion && {
      transitionDelay: `${delay}ms`
    })
  };

  return (
    <Component
      ref={elementRef}
      className={combinedClassName}
      style={combinedStyle}
      {...props}
    >
      {children}
    </Component>
  );
}

/**
 * Timeline component for staggered reveals
 * Perfect for step-by-step content reveals
 */
interface TimelineStepProps {
  children: ReactNode;
  index: number;
  className?: string;
}

export function TimelineStep({ children, index, className = '' }: TimelineStepProps) {
  const prefersReducedMotion = useReducedMotion();
  
  return (
    <div 
      className={`timeline-step ${className}`}
      style={{
        transitionDelay: prefersReducedMotion ? '0ms' : `${index * 100}ms`
      }}
    >
      {children}
    </div>
  );
}

/**
 * Timeline container that manages staggered reveals
 */
interface TimelineProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function Timeline({ 
  children, 
  className = '',
  staggerDelay = 100 
}: TimelineProps) {
  const childrenArray = Array.isArray(children) ? children : [children];
  const { elementRef, visibleItems } = useStaggeredScrollReveal(
    childrenArray.length,
    staggerDelay
  );
  
  const prefersReducedMotion = useReducedMotion();

  return (
    <div ref={elementRef} className={`timeline-container ${className}`}>
      {childrenArray.map((child, index) => (
        <div
          key={index}
          className={`timeline-step ${
            prefersReducedMotion || visibleItems[index] ? 'is-visible' : ''
          }`}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
