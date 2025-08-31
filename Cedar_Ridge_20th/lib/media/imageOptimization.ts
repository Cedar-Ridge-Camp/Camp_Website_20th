/**
 * Image optimization utilities for Cedar Ridge
 * Integrates with next/image and sharp for maximum performance
 */
import type { ImageProps } from 'next/image';

// Responsive breakpoints for image sizing
export const BREAKPOINTS = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
  '3xl': 1920,
  '4xl': 2560
} as const;

// Common aspect ratios
export const ASPECT_RATIOS = {
  square: [1, 1],
  landscape: [16, 9],
  portrait: [3, 4],
  wide: [21, 9],
  card: [4, 3],
  hero: [16, 9]
} as const;

// Image quality settings
export const QUALITY_SETTINGS = {
  low: 50,
  medium: 75,
  high: 85,
  max: 95
} as const;

// Device pixel ratios to support
export const DEVICE_RATIOS = [1, 1.5, 2, 3] as const;

/**
 * Generate responsive image sizes for different use cases
 */
export function generateImageSizes(
  baseWidth: number,
  aspectRatio: keyof typeof ASPECT_RATIOS = 'landscape'
): { width: number; height: number }[] {
  const [ratioWidth, ratioHeight] = ASPECT_RATIOS[aspectRatio];
  const aspectValue = ratioWidth / ratioHeight;
  
  // Generate sizes for all breakpoints
  const sizes = Object.values(BREAKPOINTS)
    .filter(bp => bp <= baseWidth * 1.5) // Don't generate larger than needed
    .map(width => ({
      width,
      height: Math.round(width / aspectValue)
    }));
  
  // Add the base size if not already included
  if (!sizes.find(s => s.width === baseWidth)) {
    sizes.push({
      width: baseWidth,
      height: Math.round(baseWidth / aspectValue)
    });
  }
  
  return sizes.sort((a, b) => a.width - b.width);
}

/**
 * Generate srcSet for responsive images
 */
export function generateSrcSet(
  baseSrc: string,
  sizes: { width: number; height: number }[],
  quality: keyof typeof QUALITY_SETTINGS = 'high'
): string {
  return sizes
    .map(({ width, height }) => {
      const params = new URLSearchParams({
        w: width.toString(),
        h: height.toString(),
        q: QUALITY_SETTINGS[quality].toString(),
        fm: 'webp' // Prefer WebP format
      });
      
      const src = baseSrc.includes('?') 
        ? `${baseSrc}&${params}`
        : `${baseSrc}?${params}`;
      
      return `${src} ${width}w`;
    })
    .join(', ');
}

/**
 * Generate sizes attribute for responsive images
 */
export function generateSizesAttribute(
  config: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
    default?: string;
  }
): string {
  const {
    mobile = '100vw',
    tablet = '50vw',
    desktop = '33vw',
    default = '100vw'
  } = config;
  
  const sizes = [
    `(max-width: ${BREAKPOINTS.md - 1}px) ${mobile}`,
    `(max-width: ${BREAKPOINTS.xl - 1}px) ${tablet}`,
    `(min-width: ${BREAKPOINTS.xl}px) ${desktop}`
  ];
  
  return `${sizes.join(', ')}, ${default}`;
}

/**
 * Optimized Image component props generator
 */
export function getOptimizedImageProps(
  src: string,
  alt: string,
  options: {
    width: number;
    height?: number;
    aspectRatio?: keyof typeof ASPECT_RATIOS;
    quality?: keyof typeof QUALITY_SETTINGS;
    priority?: boolean;
    placeholder?: 'blur' | 'empty';
    blurDataURL?: string;
    sizes?: string;
    className?: string;
  }
): Partial<ImageProps> {
  const {
    width,
    height,
    aspectRatio = 'landscape',
    quality = 'high',
    priority = false,
    placeholder = 'empty',
    blurDataURL,
    sizes,
    className = ''
  } = options;
  
  // Calculate height if not provided
  const [ratioWidth, ratioHeight] = ASPECT_RATIOS[aspectRatio];
  const calculatedHeight = height || Math.round(width * (ratioHeight / ratioWidth));
  
  // Generate responsive sizes
  const responsiveSizes = generateImageSizes(width, aspectRatio);
  
  // Create optimized props
  const props: Partial<ImageProps> = {
    src,
    alt,
    width,
    height: calculatedHeight,
    quality: QUALITY_SETTINGS[quality],
    priority,
    placeholder,
    sizes: sizes || generateSizesAttribute({
      mobile: width <= BREAKPOINTS.md ? '100vw' : '50vw',
      tablet: '50vw',
      desktop: '33vw'
    }),
    className: `${className} motion-safe:transition-opacity motion-safe:duration-300`.trim()
  };
  
  // Add blur placeholder if provided
  if (placeholder === 'blur' && blurDataURL) {
    props.blurDataURL = blurDataURL;
  }
  
  return props;
}

/**
 * Generate blur placeholder for images
 */
export function generateBlurPlaceholder(
  width: number = 40,
  height: number = 40,
  color: string = '#E6E0D1' // Cedar Ridge sand color
): string {
  // Simple SVG blur placeholder
  const svg = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${color}"/>
      <rect width="100%" height="100%" fill="url(#shimmer)"/>
      <defs>
        <linearGradient id="shimmer" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:rgba(255,255,255,0);stop-opacity:1" />
          <stop offset="50%" style="stop-color:rgba(255,255,255,0.2);stop-opacity:1" />
          <stop offset="100%" style="stop-color:rgba(255,255,255,0);stop-opacity:1" />
        </linearGradient>
      </defs>
    </svg>
  `;
  
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/**
 * Precompute responsive image URLs for critical images
 */
export function precomputeImageUrls(
  src: string,
  aspectRatio: keyof typeof ASPECT_RATIOS = 'landscape',
  maxWidth: number = 2048
): Record<string, string> {
  const sizes = generateImageSizes(maxWidth, aspectRatio);
  const urls: Record<string, string> = {};
  
  sizes.forEach(({ width, height }) => {
    const key = `${width}x${height}`;
    const params = new URLSearchParams({
      w: width.toString(),
      h: height.toString(),
      q: '85',
      fm: 'webp'
    });
    
    urls[key] = src.includes('?') 
      ? `${src}&${params}`
      : `${src}?${params}`;
  });
  
  return urls;
}

/**
 * Image optimization configuration for different use cases
 */
export const IMAGE_CONFIGS = {
  hero: {
    quality: 'max' as const,
    aspectRatio: 'hero' as const,
    priority: true,
    sizes: generateSizesAttribute({
      mobile: '100vw',
      tablet: '100vw',
      desktop: '100vw'
    })
  },
  
  gallery: {
    quality: 'high' as const,
    aspectRatio: 'square' as const,
    priority: false,
    sizes: generateSizesAttribute({
      mobile: '50vw',
      tablet: '33vw',
      desktop: '25vw'
    })
  },
  
  card: {
    quality: 'high' as const,
    aspectRatio: 'card' as const,
    priority: false,
    sizes: generateSizesAttribute({
      mobile: '100vw',
      tablet: '50vw',
      desktop: '33vw'
    })
  },
  
  profile: {
    quality: 'high' as const,
    aspectRatio: 'square' as const,
    priority: false,
    sizes: generateSizesAttribute({
      mobile: '25vw',
      tablet: '20vw',
      desktop: '15vw'
    })
  },
  
  thumbnail: {
    quality: 'medium' as const,
    aspectRatio: 'square' as const,
    priority: false,
    sizes: generateSizesAttribute({
      mobile: '20vw',
      tablet: '15vw',
      desktop: '10vw'
    })
  }
} as const;

/**
 * Performance monitoring for images
 */
export function trackImagePerformance(src: string, loadTime: number) {
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.log(`🖼️  Image loaded: ${src} (${loadTime}ms)`);
    
    // Track slow loading images
    if (loadTime > 2000) {
      console.warn(`🐌 Slow image load: ${src} took ${loadTime}ms`);
    }
  }
}

/**
 * Lazy loading intersection observer options
 */
export const LAZY_LOADING_OPTIONS = {
  rootMargin: '50px 0px', // Start loading 50px before entering viewport
  threshold: 0.1
};

/**
 * Image format detection and optimization
 */
export function getOptimalImageFormat(userAgent: string): 'avif' | 'webp' | 'auto' {
  // Check for AVIF support (Chrome 85+, Firefox 93+)
  if (userAgent.includes('Chrome/') && 
      parseInt(userAgent.match(/Chrome\/(\d+)/)?.[1] || '0') >= 85) {
    return 'avif';
  }
  
  // Check for WebP support (most modern browsers)
  if (userAgent.includes('Chrome/') || 
      userAgent.includes('Firefox/') || 
      userAgent.includes('Safari/')) {
    return 'webp';
  }
  
  // Fallback to auto format selection
  return 'auto';
}

/**
 * Critical image preloading
 */
export function preloadCriticalImages(images: Array<{ src: string; sizes?: string }>) {
  if (typeof window === 'undefined') return;
  
  images.forEach(({ src, sizes }) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = src;
    
    if (sizes) {
      link.setAttribute('imagesizes', sizes);
    }
    
    document.head.appendChild(link);
  });
}

/**
 * Image error handling and fallbacks
 */
export function getImageFallbacks(src: string): string[] {
  // Generate fallback URLs for different scenarios
  const fallbacks = [src];
  
  // Try WebP version
  if (!src.includes('fm=webp')) {
    const webpSrc = src.includes('?') 
      ? `${src}&fm=webp`
      : `${src}?fm=webp`;
    fallbacks.unshift(webpSrc);
  }
  
  // Add placeholder as ultimate fallback
  fallbacks.push(generateBlurPlaceholder());
  
  return fallbacks;
}
