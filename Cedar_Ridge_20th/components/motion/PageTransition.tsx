/**
 * Page transition components using Framer Motion
 * Dynamically loaded to avoid adding unnecessary JS to initial bundle
 */
'use client';

import { ReactNode, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useReducedMotion } from '../../hooks/useReducedMotion';

// Dynamically import Framer Motion to avoid including it in initial bundle
const MotionDiv = dynamic(
  () => import('framer-motion').then(mod => mod.motion.div),
  { 
    ssr: false,
    loading: () => <div>Loading...</div>
  }
);

const AnimatePresence = dynamic(
  () => import('framer-motion').then(mod => mod.AnimatePresence),
  { ssr: false }
);

interface PageTransitionProps {
  children: ReactNode;
  layoutId?: string;
  className?: string;
}

/**
 * Main page transition wrapper
 * Uses cross-fade and subtle scale for smooth transitions
 */
export function PageTransition({ 
  children, 
  layoutId,
  className = '' 
}: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();

  // If user prefers reduced motion, render without animations
  if (prefersReducedMotion) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <Suspense fallback={<div className={className}>{children}</div>}>
      <AnimatePresence mode="wait">
        <MotionDiv
          key={layoutId || 'page'}
          layoutId={layoutId}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{
            duration: 0.4,
            ease: [0.4, 0, 0.2, 1] // Custom easing for natural feel
          }}
          className={className}
        >
          {children}
        </MotionDiv>
      </AnimatePresence>
    </Suspense>
  );
}

/**
 * Hero media transition with shared layout
 * Perfect for hero images that need to transition between pages
 */
interface HeroTransitionProps {
  children: ReactNode;
  mediaId: string;
  className?: string;
}

export function HeroTransition({ 
  children, 
  mediaId, 
  className = '' 
}: HeroTransitionProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <Suspense fallback={<div className={className}>{children}</div>}>
      <MotionDiv
        layoutId={`hero-${mediaId}`}
        transition={{
          duration: 0.5,
          ease: [0.4, 0, 0.2, 1]
        }}
        className={className}
      >
        {children}
      </MotionDiv>
    </Suspense>
  );
}

/**
 * Stagger children animation for lists and grids
 * Useful for gallery items, feature cards, etc.
 */
interface StaggerProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerChildren({ 
  children, 
  className = '',
  staggerDelay = 0.1 
}: StaggerProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <Suspense fallback={<div className={className}>{children}</div>}>
      <MotionDiv
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              staggerChildren: staggerDelay,
              delayChildren: 0.1
            }
          }
        }}
        className={className}
      >
        {children}
      </MotionDiv>
    </Suspense>
  );
}

/**
 * Individual stagger item
 * Use within StaggerChildren for automatic staggered reveals
 */
interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '' }: StaggerItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }

  return (
    <Suspense fallback={<div className={className}>{children}</div>}>
      <MotionDiv
        variants={{
          hidden: { 
            opacity: 0, 
            y: 12 
          },
          visible: { 
            opacity: 1, 
            y: 0,
            transition: {
              duration: 0.4,
              ease: [0.4, 0, 0.2, 1]
            }
          }
        }}
        className={className}
      >
        {children}
      </MotionDiv>
    </Suspense>
  );
}
