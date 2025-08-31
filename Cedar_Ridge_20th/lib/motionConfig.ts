/**
 * Framer Motion configuration and utilities
 * Centralized motion settings for consistent animations
 */

// Animation variants for common patterns
export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

export const slideUp = {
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
};

export const slideInFromLeft = {
  hidden: { 
    opacity: 0, 
    x: -20 
  },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: {
      duration: 0.4,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

export const scaleIn = {
  hidden: { 
    opacity: 0, 
    scale: 0.95 
  },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: {
      duration: 0.4,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

// Page transition variants
export const pageTransition = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.05 },
  transition: {
    duration: 0.4,
    ease: [0.4, 0, 0.2, 1]
  }
};

// Stagger container variants
export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1
    }
  }
};

// Timeline step variants for progressive reveals
export const timelineVariants = {
  hidden: { 
    opacity: 0, 
    x: -20 
  },
  visible: (index: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.4,
      delay: index * 0.1,
      ease: [0.4, 0, 0.2, 1]
    }
  })
};

// Button hover variants
export const buttonHover = {
  hover: {
    y: -2,
    transition: {
      duration: 0.12,
      ease: [0.4, 0, 0.2, 1]
    }
  },
  tap: {
    y: -1,
    transition: {
      duration: 0.09,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

// Card hover variants
export const cardHover = {
  hover: {
    y: -4,
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

// Gallery item variants
export const galleryItemHover = {
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: [0.4, 0, 0.2, 1]
    }
  }
};

// Easing functions
export const easings = {
  easeInOut: [0.4, 0, 0.2, 1],
  easeOut: [0, 0, 0.2, 1],
  easeIn: [0.4, 0, 1, 1],
  bounce: [0.68, -0.55, 0.265, 1.55]
} as const;

// Duration constants
export const durations = {
  fast: 0.12,
  normal: 0.2,
  slow: 0.3,
  entrance: 0.4,
  page: 0.5
} as const;

/**
 * Utility function to create motion-safe variants
 * Returns empty object if user prefers reduced motion
 */
export function createMotionVariants<T extends Record<string, any>>(
  variants: T,
  prefersReducedMotion: boolean
): T | {} {
  return prefersReducedMotion ? {} : variants;
}

/**
 * Utility to create staggered animation configurations
 */
export function createStaggerConfig(
  delay: number = 0.1,
  duration: number = 0.4
) {
  return {
    staggerChildren: delay,
    delayChildren: duration * 0.25
  };
}

/**
 * Performance optimized motion settings
 * Reduces motion complexity on slower devices
 */
export function getOptimizedMotionConfig() {
  // Simple performance detection
  const isSlowDevice = typeof window !== 'undefined' && 
    (navigator.hardwareConcurrency || 4) < 4;

  return {
    // Reduce animation complexity on slower devices
    skipAnimations: isSlowDevice,
    reducedDuration: isSlowDevice ? 0.2 : 0.4,
    reduceParallax: isSlowDevice,
    // Disable complex animations on mobile for better performance
    disableComplexAnimations: typeof window !== 'undefined' && 
      window.innerWidth < 768
  };
}
