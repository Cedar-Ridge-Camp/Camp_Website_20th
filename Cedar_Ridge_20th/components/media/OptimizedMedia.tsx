/**
 * CLS-free optimized media components for Cedar Ridge
 * Ensures static dimensions and prevents layout shift
 */

'use client';

import Image from 'next/image';
import { useState, useRef, useEffect } from 'react';

// Common aspect ratios for Cedar Ridge imagery
export const ASPECT_RATIOS = {
  hero: 16 / 9,        // 1.778:1 - Wide hero images
  landscape: 4 / 3,    // 1.333:1 - Standard landscape photos
  portrait: 3 / 4,     // 0.75:1 - Portrait orientation
  square: 1 / 1,       // 1:1 - Square images for cards
  golden: 1.618 / 1,   // 1.618:1 - Golden ratio
  gallery: 3 / 2,      // 1.5:1 - Gallery thumbnail standard
  og: 1200 / 630       // 1.905:1 - Open Graph image ratio
} as const;

interface OptimizedImageProps {
  src: string;
  alt: string;
  aspectRatio?: keyof typeof ASPECT_RATIOS | number;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  sizes?: string;
  quality?: number;
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  loading?: 'lazy' | 'eager';
  onLoad?: () => void;
  onError?: () => void;
}

/**
 * Optimized image component with guaranteed dimensions
 */
export function OptimizedImage({
  src,
  alt,
  aspectRatio = 'landscape',
  width = 800,
  height,
  className = '',
  priority = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  quality = 85,
  placeholder = 'blur',
  blurDataURL,
  loading = 'lazy',
  onLoad,
  onError
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Calculate dimensions based on aspect ratio
  const ratio = typeof aspectRatio === 'string' 
    ? ASPECT_RATIOS[aspectRatio] 
    : aspectRatio;
  
  const calculatedHeight = height || Math.round(width / ratio);
  const calculatedWidth = width;

  // Generate low-quality placeholder if not provided
  const defaultBlurDataURL = blurDataURL || generateBlurDataURL(calculatedWidth, calculatedHeight);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setHasError(true);
    onError?.();
  };

  if (hasError) {
    return (
      <div 
        className={`flex items-center justify-center bg-cr-forest-2 text-cr-forest-7 ${className}`}
        style={{ 
          width: calculatedWidth, 
          height: calculatedHeight,
          aspectRatio: ratio
        }}
        role="img"
        aria-label={`Failed to load image: ${alt}`}
      >
        <div className="text-center p-4">
          <svg 
            className="w-8 h-8 mx-auto mb-2 opacity-50" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" 
            />
          </svg>
          <p className="text-xs">Image unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`relative overflow-hidden ${className}`}
      style={{ 
        width: calculatedWidth, 
        height: calculatedHeight,
        aspectRatio: ratio
      }}
    >
      <Image
        src={src}
        alt={alt}
        width={calculatedWidth}
        height={calculatedHeight}
        priority={priority}
        sizes={sizes}
        quality={quality}
        placeholder={placeholder}
        blurDataURL={placeholder === 'blur' ? defaultBlurDataURL : undefined}
        loading={priority ? 'eager' : loading}
        onLoad={handleLoad}
        onError={handleError}
        className={`
          object-cover transition-opacity duration-300
          ${isLoaded ? 'opacity-100' : 'opacity-0'}
        `}
        style={{
          width: '100%',
          height: '100%'
        }}
      />
      
      {/* Loading state */}
      {!isLoaded && (
        <div 
          className="absolute inset-0 bg-cr-forest-2 animate-pulse flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="text-cr-forest-7 text-sm">Loading...</div>
        </div>
      )}
    </div>
  );
}

/**
 * Hero image component with guaranteed aspect ratio
 */
export function HeroImage({
  src,
  alt,
  className = '',
  priority = true,
  quality = 90
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  quality?: number;
}) {
  return (
    <div className={`w-full ${className}`} style={{ aspectRatio: ASPECT_RATIOS.hero }}>
      <OptimizedImage
        src={src}
        alt={alt}
        aspectRatio="hero"
        width={1920}
        priority={priority}
        quality={quality}
        sizes="100vw"
        className="w-full h-full"
      />
    </div>
  );
}

/**
 * Gallery image component with consistent dimensions
 */
export function GalleryImage({
  src,
  alt,
  className = '',
  onClick
}: {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-lg transition-transform duration-200 hover:scale-105 ${className}`}
      style={{ aspectRatio: ASPECT_RATIOS.gallery }}
      aria-label={`View larger image: ${alt}`}
    >
      <OptimizedImage
        src={src}
        alt={alt}
        aspectRatio="gallery"
        width={400}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className="w-full h-full"
      />
      
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
        <svg 
          className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" 
          />
        </svg>
      </div>
    </button>
  );
}

/**
 * Program card image with consistent aspect ratio
 */
export function ProgramCardImage({
  src,
  alt,
  className = ''
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`w-full ${className}`} style={{ aspectRatio: ASPECT_RATIOS.landscape }}>
      <OptimizedImage
        src={src}
        alt={alt}
        aspectRatio="landscape"
        width={600}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="w-full h-full rounded-t-lg"
      />
    </div>
  );
}

/**
 * Avatar/profile image with square aspect ratio
 */
export function AvatarImage({
  src,
  alt,
  size = 64,
  className = ''
}: {
  src: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  return (
    <div 
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size }}
    >
      <OptimizedImage
        src={src}
        alt={alt}
        aspectRatio="square"
        width={size}
        height={size}
        sizes={`${size}px`}
        className="w-full h-full"
      />
    </div>
  );
}

/**
 * Responsive video component with aspect ratio preservation
 */
export function ResponsiveVideo({
  src,
  poster,
  aspectRatio = 'hero',
  className = '',
  autoPlay = false,
  muted = true,
  loop = false,
  controls = true
}: {
  src: string;
  poster?: string;
  aspectRatio?: keyof typeof ASPECT_RATIOS;
  className?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const ratio = ASPECT_RATIOS[aspectRatio];

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      const handleLoadedData = () => setIsLoaded(true);
      video.addEventListener('loadeddata', handleLoadedData);
      return () => video.removeEventListener('loadeddata', handleLoadedData);
    }
  }, []);

  return (
    <div 
      className={`relative w-full ${className}`}
      style={{ aspectRatio: ratio }}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        controls={controls}
        className={`
          w-full h-full object-cover transition-opacity duration-300
          ${isLoaded ? 'opacity-100' : 'opacity-0'}
        `}
        style={{ aspectRatio: ratio }}
      >
        Your browser does not support the video tag.
      </video>
      
      {/* Loading placeholder */}
      {!isLoaded && (
        <div 
          className="absolute inset-0 bg-cr-forest-2 animate-pulse flex items-center justify-center"
          style={{ aspectRatio: ratio }}
        >
          <div className="text-cr-forest-7">Loading video...</div>
        </div>
      )}
    </div>
  );
}

/**
 * Generate a simple blur data URL for placeholder
 */
function generateBlurDataURL(width: number, height: number): string {
  // Create a simple 10x10 SVG blur placeholder
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="blur">
          <feGaussianBlur stdDeviation="4"/>
        </filter>
      </defs>
      <rect width="100%" height="100%" fill="#F7F7F5" filter="url(#blur)"/>
    </svg>
  `;
  
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/**
 * Image loading utilities
 */
export class ImagePreloader {
  private static cache = new Set<string>();
  
  static preload(src: string): Promise<void> {
    if (this.cache.has(src)) {
      return Promise.resolve();
    }
    
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        this.cache.add(src);
        resolve();
      };
      img.onerror = reject;
      img.src = src;
    });
  }
  
  static preloadMultiple(sources: string[]): Promise<void[]> {
    return Promise.all(sources.map(src => this.preload(src)));
  }
}

/**
 * Hook for lazy loading images with intersection observer
 */
export function useLazyImage(threshold = 0.1) {
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, [threshold]);

  return { imgRef, isInView };
}
