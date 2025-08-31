/**
 * Reduced motion alternatives for all animations
 * Provides accessible fallbacks that maintain visual feedback
 */
'use client';

import { ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

// Alternative to scroll reveal animations
interface StaticRevealProps {
  children: ReactNode;
  className?: string;
}

export function StaticReveal({ children, className = '' }: StaticRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (prefersReducedMotion) {
    // Show content immediately with subtle visual enhancement
    return (
      <div className={`motion-feedback ${className}`}>
        {children}
      </div>
    );
  }
  
  // Use regular scroll reveal for users who can see motion
  return (
    <div className={`scroll-reveal ${className}`}>
      {children}
    </div>
  );
}

// Alternative to page transitions
interface StaticTransitionProps {
  children: ReactNode;
  className?: string;
}

export function StaticTransition({ children, className = '' }: StaticTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (prefersReducedMotion) {
    // Instant transition with focus management
    return (
      <div className={`slide-alt active ${className}`} tabIndex={-1}>
        {children}
      </div>
    );
  }
  
  // Dynamic import of motion components for non-reduced motion users
  const PageTransition = dynamic(
    () => import('../motion/PageTransition').then(mod => mod.PageTransition),
    { 
      ssr: false,
      loading: () => <div className={className}>{children}</div>
    }
  );
  
  return (
    <PageTransition className={className}>
      {children}
    </PageTransition>
  );
}

// Alternative to hover animations
interface StaticHoverProps {
  children: ReactNode;
  className?: string;
  enhancedFeedback?: boolean;
}

export function StaticHover({ 
  children, 
  className = '',
  enhancedFeedback = true 
}: StaticHoverProps) {
  const prefersReducedMotion = useReducedMotion();
  
  const feedbackClass = prefersReducedMotion && enhancedFeedback 
    ? 'motion-feedback' 
    : '';
  
  return (
    <div className={`${feedbackClass} ${className}`}>
      {children}
    </div>
  );
}

// Alternative loading states
interface StaticLoadingProps {
  isLoading: boolean;
  children: ReactNode;
  loadingText?: string;
  className?: string;
}

export function StaticLoading({ 
  isLoading, 
  children, 
  loadingText = 'Loading...',
  className = '' 
}: StaticLoadingProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (isLoading) {
    if (prefersReducedMotion) {
      // Static loading indicator
      return (
        <div className={`loading-static ${className}`} aria-live="polite">
          <span className="sr-only">{loadingText}</span>
          {loadingText}
        </div>
      );
    } else {
      // Animated loading spinner
      return (
        <div className={`flex items-center justify-center ${className}`} aria-live="polite">
          <div className="animate-spin w-5 h-5 border-2 border-current border-t-transparent rounded-full mr-2" />
          <span>{loadingText}</span>
        </div>
      );
    }
  }
  
  return <>{children}</>;
}

// Alternative to timeline animations  
interface StaticTimelineProps {
  items: Array<{
    id: string;
    content: ReactNode;
  }>;
  className?: string;
}

export function StaticTimeline({ items, className = '' }: StaticTimelineProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (prefersReducedMotion) {
    // Show all items immediately with visual hierarchy
    return (
      <div className={`space-y-6 ${className}`}>
        {items.map((item, index) => (
          <div 
            key={item.id} 
            className="opacity-100 transform-none border-l-4 border-cr-copper pl-6"
            style={{ '--stagger-delay': `${index * 100}ms` } as React.CSSProperties}
          >
            {item.content}
          </div>
        ))}
      </div>
    );
  }
  
  // Use animated timeline for motion-enabled users
  const Timeline = dynamic(
    () => import('../motion/ScrollReveal').then(mod => mod.Timeline),
    { 
      ssr: false,
      loading: () => (
        <div className={`space-y-6 ${className}`}>
          {items.map((item) => (
            <div key={item.id}>{item.content}</div>
          ))}
        </div>
      )
    }
  );
  
  return (
    <Timeline className={className}>
      {items.map((item) => (
        <div key={item.id}>{item.content}</div>
      ))}
    </Timeline>
  );
}

// Alternative to card parallax
interface StaticCardProps {
  children: ReactNode;
  backgroundImage?: string;
  className?: string;
}

export function StaticCard({ 
  children, 
  backgroundImage, 
  className = '' 
}: StaticCardProps) {
  const prefersReducedMotion = useReducedMotion();
  
  if (prefersReducedMotion) {
    // Static card with enhanced focus states
    return (
      <div 
        className={`relative overflow-hidden rounded-lg motion-feedback ${className}`}
        style={backgroundImage ? {
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : {}}
      >
        <div className="relative z-10">
          {children}
        </div>
      </div>
    );
  }
  
  // Use parallax card for motion-enabled users
  const Card = dynamic(
    () => import('../ui/Card').then(mod => mod.Card),
    { 
      ssr: false,
      loading: () => (
        <div className={`relative overflow-hidden rounded-lg ${className}`}>
          {children}
        </div>
      )
    }
  );
  
  return (
    <Card backgroundImage={backgroundImage} className={className}>
      {children}
    </Card>
  );
}

// Alternative to button animations
interface StaticButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export function StaticButton({ 
  children, 
  variant = 'primary',
  className = '',
  ...buttonProps 
}: StaticButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  
  const baseClasses = [
    'inline-flex items-center justify-center',
    'font-medium rounded-md border transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-cr-copper',
    'disabled:opacity-50 disabled:cursor-not-allowed'
  ];
  
  const variantClasses = {
    primary: 'bg-cr-copper text-white border-cr-copper hover:bg-cr-copper-hover',
    secondary: 'bg-transparent text-cr-forest border-cr-forest hover:bg-cr-forest hover:text-white',
    ghost: 'bg-transparent text-cr-forest border-transparent hover:bg-cr-sand'
  };
  
  // Enhanced feedback for reduced motion users
  const motionClass = prefersReducedMotion ? 'motion-feedback' : '';
  
  const combinedClasses = [
    ...baseClasses,
    variantClasses[variant],
    motionClass,
    className
  ].join(' ');
  
  return (
    <button className={combinedClasses} {...buttonProps}>
      {children}
    </button>
  );
}

// Accessible progress indicator
interface ProgressProps {
  value: number;
  max: number;
  label: string;
  showText?: boolean;
  className?: string;
}

export function AccessibleProgress({ 
  value, 
  max, 
  label,
  showText = true,
  className = '' 
}: ProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const percentage = Math.round((value / max) * 100);
  
  return (
    <div className={className}>
      {showText && (
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-cr-ink">{label}</span>
          <span className="text-sm text-cr-ink">{percentage}%</span>
        </div>
      )}
      
      <div 
        className="w-full bg-cr-sand rounded-full h-3"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={`${label}: ${percentage}% complete`}
      >
        <div 
          className={`bg-cr-copper h-3 rounded-full ${
            prefersReducedMotion ? '' : 'transition-all duration-300 ease-out'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      
      <span className="sr-only">
        {label}: {value} of {max} complete
      </span>
    </div>
  );
}

// Import dynamic for lazy loading
import dynamic from 'next/dynamic';
