/**
 * Card component with parallax hover effect
 * Background image parallax constrained to 4px for subtle effect
 */
import { ReactNode, HTMLAttributes, CSSProperties } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  backgroundImage?: string;
  variant?: 'default' | 'elevated' | 'flat';
  padding?: 'sm' | 'md' | 'lg';
  as?: keyof JSX.IntrinsicElements;
}

export function Card({
  children,
  backgroundImage,
  variant = 'default',
  padding = 'md',
  as: Component = 'div',
  className = '',
  style,
  ...props
}: CardProps) {
  const prefersReducedMotion = useReducedMotion();

  // Base card classes
  const baseClasses = [
    'relative',
    'rounded-lg',
    'transition-all',
    'duration-200',
    'motion-container'
  ];

  // Variant-specific classes
  const variantClasses = {
    default: [
      'bg-white',
      'border',
      'border-cr-forest-6',
      'shadow-sm',
      'hover:shadow-md'
    ],
    elevated: [
      'bg-white',
      'shadow-md',
      'hover:shadow-lg'
    ],
    flat: [
      'bg-cr-sand',
      'border',
      'border-cr-forest-6'
    ]
  };

  // Padding classes
  const paddingClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8'
  };

  // Add parallax class if background image exists
  const parallaxClasses = backgroundImage && !prefersReducedMotion ? ['card-parallax'] : [];

  const combinedClasses = [
    ...baseClasses,
    ...variantClasses[variant],
    ...parallaxClasses,
    paddingClasses[padding],
    className
  ].filter(Boolean).join(' ');

  const cardStyle: CSSProperties = {
    ...style,
    // Disable motion effects if user prefers reduced motion
    ...(prefersReducedMotion && {
      transition: 'none'
    })
  };

  return (
    <Component
      className={combinedClasses}
      style={cardStyle}
      {...props}
    >
      {/* Background image with parallax effect */}
      {backgroundImage && (
        <div 
          className="card-bg absolute inset-0 rounded-lg"
          style={{
            backgroundImage: `url(${backgroundImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            zIndex: -1,
            // Disable transform if user prefers reduced motion
            ...(prefersReducedMotion && {
              transform: 'none !important',
              transition: 'none'
            })
          }}
        />
      )}
      
      {/* Card content */}
      <div className="relative z-10">
        {children}
      </div>
    </Component>
  );
}

/**
 * Gallery Card for image collections
 * Optimized for touch interactions and native lazy loading
 */
interface GalleryCardProps extends HTMLAttributes<HTMLDivElement> {
  src: string;
  alt: string;
  title?: string;
  description?: ReactNode;
  aspectRatio?: 'square' | 'landscape' | 'portrait';
  loading?: 'eager' | 'lazy';
}

export function GalleryCard({
  src,
  alt,
  title,
  description,
  aspectRatio = 'landscape',
  loading = 'lazy',
  className = '',
  ...props
}: GalleryCardProps) {
  const prefersReducedMotion = useReducedMotion();

  const aspectRatioClasses = {
    square: 'aspect-square',
    landscape: 'aspect-video',
    portrait: 'aspect-[3/4]'
  };

  const galleryClasses = [
    'gallery-item',
    'group',
    'relative',
    'overflow-hidden',
    'rounded-lg',
    'bg-cr-sand',
    'cursor-pointer',
    aspectRatioClasses[aspectRatio],
    className
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={galleryClasses}
      style={{
        // Disable motion if user prefers reduced motion
        ...(prefersReducedMotion && {
          transform: 'none !important',
          transition: 'none'
        })
      }}
      {...props}
    >
      {/* Main image */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        style={{
          // Disable scale effect if user prefers reduced motion
          ...(prefersReducedMotion && {
            transform: 'none !important',
            transition: 'none'
          })
        }}
      />
      
      {/* Overlay content */}
      {(title || description) && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
          <div className="text-white">
            {title && (
              <h3 className="font-semibold text-lg mb-1">{title}</h3>
            )}
            {description && (
              <div className="text-sm opacity-90">{description}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Feature Card for highlighting programs/services
 * Includes subtle hover animations and accessibility features
 */
interface FeatureCardProps extends HTMLAttributes<HTMLDivElement> {
  icon?: ReactNode;
  title: string;
  description: ReactNode;
  href?: string;
  actionText?: string;
}

export function FeatureCard({
  icon,
  title,
  description,
  href,
  actionText = 'Learn more',
  className = '',
  ...props
}: FeatureCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const Component = href ? 'a' : 'div';

  const cardClasses = [
    'group',
    'block',
    'p-6',
    'bg-white',
    'border',
    'border-cr-forest-6',
    'rounded-lg',
    'shadow-sm',
    'hover:shadow-md',
    'transition-all',
    'duration-200',
    'focus-motion',
    className
  ].filter(Boolean).join(' ');

  const cardProps = {
    className: cardClasses,
    style: {
      // Disable motion if user prefers reduced motion
      ...(prefersReducedMotion && {
        transform: 'none !important',
        transition: 'none'
      })
    },
    ...(href && { href }),
    ...props
  };

  return (
    <Component {...cardProps}>
      {/* Icon */}
      {icon && (
        <div className="text-cr-copper mb-4 text-2xl">
          {icon}
        </div>
      )}
      
      {/* Title */}
      <h3 className="text-xl font-semibold text-cr-ink mb-3 group-hover:text-cr-forest transition-colors duration-200">
        {title}
      </h3>
      
      {/* Description */}
      <div className="text-cr-ink/80 mb-4 leading-relaxed">
        {description}
      </div>
      
      {/* Action link */}
      {href && (
        <div className="text-cr-forest font-medium group-hover:text-cr-copper transition-colors duration-200">
          {actionText} →
        </div>
      )}
    </Component>
  );
}
