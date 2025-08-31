/**
 * Optimized Image component with performance monitoring
 * Wraps next/image with Cedar Ridge optimizations
 */
'use client';

import Image, { type ImageProps } from 'next/image';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { 
  getOptimizedImageProps, 
  generateBlurPlaceholder,
  trackImagePerformance,
  type ASPECT_RATIOS,
  type QUALITY_SETTINGS,
  IMAGE_CONFIGS
} from '@/lib/media/imageOptimization';

interface OptimizedImageProps extends Omit<ImageProps, 'src' | 'alt'> {
  src: string;
  alt: string;
  aspectRatio?: keyof typeof ASPECT_RATIOS;
  quality?: keyof typeof QUALITY_SETTINGS;
  config?: keyof typeof IMAGE_CONFIGS;
  fallbackSrc?: string;
  onLoadComplete?: (duration: number) => void;
  trackPerformance?: boolean;
  showLoadingState?: boolean;
  errorFallback?: React.ReactNode;
}

export function OptimizedImage({
  src,
  alt,
  width,
  height,
  aspectRatio = 'landscape',
  quality = 'high',
  config,
  fallbackSrc,
  onLoadComplete,
  trackPerformance = false,
  showLoadingState = true,
  errorFallback,
  className,
  placeholder = 'blur',
  blurDataURL,
  ...props
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  const loadStartTime = useRef<number>(0);

  // Use predefined config if provided
  const imageConfig = config ? IMAGE_CONFIGS[config] : {};
  
  // Generate optimized props
  const optimizedProps = getOptimizedImageProps(currentSrc, alt, {
    width: width as number,
    height: height as number,
    aspectRatio,
    quality,
    placeholder,
    blurDataURL: blurDataURL || generateBlurPlaceholder(),
    ...imageConfig,
    ...props
  });

  // Track loading start time
  useEffect(() => {
    if (trackPerformance) {
      loadStartTime.current = performance.now();
    }
  }, [currentSrc, trackPerformance]);

  const handleLoadStart = () => {
    setIsLoading(true);
    setHasError(false);
    if (trackPerformance) {
      loadStartTime.current = performance.now();
    }
  };

  const handleLoadComplete = () => {
    setIsLoading(false);
    
    if (trackPerformance && loadStartTime.current) {
      const loadTime = performance.now() - loadStartTime.current;
      trackImagePerformance(currentSrc, loadTime);
      onLoadComplete?.(loadTime);
    }
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    
    // Try fallback source if available
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setHasError(false);
      return;
    }
    
    console.warn(`Failed to load image: ${currentSrc}`);
  };

  // Show error fallback if provided and image failed to load
  if (hasError && errorFallback) {
    return <>{errorFallback}</>;
  }

  // Show placeholder for broken images
  if (hasError) {
    return (
      <div 
        className={cn(
          'flex items-center justify-center bg-cr-sand text-cr-ink/60 text-sm',
          className
        )}
        style={{ 
          width: optimizedProps.width, 
          height: optimizedProps.height 
        }}
        role="img"
        aria-label={`Failed to load: ${alt}`}
      >
        <div className="text-center p-4">
          <div className="mb-2">📷</div>
          <div>Image unavailable</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <Image
        {...optimizedProps}
        src={currentSrc}
        alt={alt}
        className={cn(
          // Base image styles
          'block',
          // Loading state
          isLoading && showLoadingState && 'opacity-0',
          // Transition when loaded
          !isLoading && 'opacity-100 transition-opacity duration-300',
          className
        )}
        onLoadStart={handleLoadStart}
        onLoad={handleLoadComplete}
        onError={handleError}
        {...props}
      />
      
      {/* Loading overlay */}
      {isLoading && showLoadingState && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-cr-sand animate-pulse"
          aria-label="Loading image"
        >
          <div className="text-cr-ink/40">
            <svg 
              className="w-8 h-8 animate-spin" 
              fill="none" 
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle 
                className="opacity-25" 
                cx="12" 
                cy="12" 
                r="10" 
                stroke="currentColor" 
                strokeWidth="4"
              />
              <path 
                className="opacity-75" 
                fill="currentColor" 
                d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Gallery Image component with lightbox support
 */
interface GalleryImageProps extends Omit<OptimizedImageProps, 'config'> {
  caption?: string;
  category?: string;
  year?: number;
  onClick?: () => void;
}

export function GalleryImage({
  src,
  alt,
  caption,
  category,
  year,
  onClick,
  className,
  ...props
}: GalleryImageProps) {
  return (
    <div 
      className={cn(
        'group relative overflow-hidden rounded-lg bg-cr-sand cursor-pointer',
        'hover:shadow-lg transition-all duration-300',
        'focus:outline-none focus:ring-2 focus:ring-cr-copper',
        className
      )}
      onClick={onClick}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={onClick ? 0 : -1}
      role={onClick ? 'button' : undefined}
      aria-label={onClick ? `View larger image: ${alt}` : undefined}
    >
      <OptimizedImage
        src={src}
        alt={alt}
        config="gallery"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        {...props}
      />
      
      {/* Overlay with caption */}
      {(caption || category || year) && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            {caption && (
              <p className="text-sm font-medium mb-1">{caption}</p>
            )}
            {(category || year) && (
              <div className="text-xs opacity-90 flex gap-2">
                {category && <span>{category}</span>}
                {year && <span>{year}</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Hero Image component with optimized loading
 */
interface HeroImageProps extends Omit<OptimizedImageProps, 'config'> {
  overlay?: boolean;
  overlayOpacity?: number;
}

export function HeroImage({
  src,
  alt,
  overlay = true,
  overlayOpacity = 0.4,
  className,
  children,
  ...props
}: HeroImageProps & { children?: React.ReactNode }) {
  return (
    <div className="relative">
      <OptimizedImage
        src={src}
        alt={alt}
        config="hero"
        priority
        className={cn('w-full h-full object-cover', className)}
        {...props}
      />
      
      {/* Dark overlay for text readability */}
      {overlay && (
        <div 
          className="absolute inset-0 bg-black"
          style={{ opacity: overlayOpacity }}
          aria-hidden="true"
        />
      )}
      
      {/* Content overlay */}
      {children && (
        <div className="absolute inset-0 flex items-center justify-center text-white">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Avatar/Profile Image component
 */
interface AvatarImageProps extends Omit<OptimizedImageProps, 'config' | 'aspectRatio'> {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  name?: string;
  fallbackInitials?: string;
}

export function AvatarImage({
  src,
  alt,
  size = 'md',
  name,
  fallbackInitials,
  className,
  ...props
}: AvatarImageProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-base',
    xl: 'w-24 h-24 text-lg'
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const initials = fallbackInitials || (name ? getInitials(name) : '?');

  return (
    <div className={cn('relative rounded-full overflow-hidden', sizeClasses[size], className)}>
      <OptimizedImage
        src={src}
        alt={alt}
        config="profile"
        aspectRatio="square"
        className="w-full h-full object-cover"
        errorFallback={
          <div className="w-full h-full bg-cr-sand flex items-center justify-center text-cr-ink font-medium">
            {initials}
          </div>
        }
        {...props}
      />
    </div>
  );
}

/**
 * Background Image component for sections
 */
interface BackgroundImageProps {
  src: string;
  alt?: string;
  overlay?: boolean;
  overlayOpacity?: number;
  className?: string;
  children?: React.ReactNode;
}

export function BackgroundImage({
  src,
  alt = '',
  overlay = true,
  overlayOpacity = 0.5,
  className,
  children
}: BackgroundImageProps) {
  return (
    <div className={cn('relative', className)}>
      {/* Background image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${src})` }}
        role="img"
        aria-label={alt}
      />
      
      {/* Overlay */}
      {overlay && (
        <div 
          className="absolute inset-0 bg-black"
          style={{ opacity: overlayOpacity }}
          aria-hidden="true"
        />
      )}
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}
