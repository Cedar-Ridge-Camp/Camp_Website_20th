/**
 * Enhanced Button component with micro-interactions
 * Includes elevation and shadow bloom effects
 */
import { ButtonHTMLAttributes, ReactNode, forwardRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}, ref) => {
  const prefersReducedMotion = useReducedMotion();
  
  // Base classes for all buttons
  const baseClasses = [
    'btn-motion',
    'motion-base',
    'focus-motion',
    'inline-flex',
    'items-center',
    'justify-center',
    'font-medium',
    'rounded-md',
    'border',
    'transition-all',
    'duration-200',
    'cursor-pointer',
    'select-none'
  ];

  // Variant-specific classes
  const variantClasses = {
    primary: [
      'btn-primary',
      'bg-cr-copper',
      'text-white',
      'border-cr-copper',
      'hover:bg-cr-copper-hover',
      'hover:border-cr-copper-hover'
    ],
    secondary: [
      'btn-secondary',
      'bg-transparent',
      'text-cr-forest',
      'border-cr-forest',
      'hover:bg-cr-forest',
      'hover:text-white'
    ],
    ghost: [
      'bg-transparent',
      'text-cr-forest',
      'border-transparent',
      'hover:bg-cr-forest-6',
      'hover:text-cr-spruce'
    ]
  };

  // Size-specific classes
  const sizeClasses = {
    sm: ['px-3', 'py-1.5', 'text-sm'],
    md: ['px-4', 'py-2', 'text-base'],
    lg: ['px-6', 'py-3', 'text-lg']
  };

  // Disabled state classes
  const disabledClasses = disabled || isLoading ? [
    'opacity-50',
    'cursor-not-allowed',
    'pointer-events-none'
  ] : [];

  // Combine all classes
  const combinedClasses = [
    ...baseClasses,
    ...variantClasses[variant],
    ...sizeClasses[size],
    ...disabledClasses,
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      ref={ref}
      className={combinedClasses}
      disabled={disabled || isLoading}
      style={{
        // Disable motion effects if user prefers reduced motion
        ...(prefersReducedMotion && {
          transition: 'none',
          transform: 'none'
        })
      }}
      {...props}
    >
      {/* Left icon */}
      {leftIcon && !isLoading && (
        <span className="mr-2 -ml-1">
          {leftIcon}
        </span>
      )}
      
      {/* Loading spinner */}
      {isLoading && (
        <span className="mr-2 -ml-1">
          <LoadingSpinner size={size} />
        </span>
      )}
      
      {/* Button text */}
      <span>{children}</span>
      
      {/* Right icon */}
      {rightIcon && !isLoading && (
        <span className="ml-2 -mr-1">
          {rightIcon}
        </span>
      )}
    </button>
  );
});

Button.displayName = 'Button';

/**
 * Simple loading spinner component
 * Respects reduced motion preferences
 */
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

function LoadingSpinner({ size = 'md' }: LoadingSpinnerProps) {
  const prefersReducedMotion = useReducedMotion();
  
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  if (prefersReducedMotion) {
    // Show static dots for users who prefer reduced motion
    return (
      <div className={`${sizeClasses[size]} flex items-center justify-center`}>
        <div className="text-current opacity-60">•••</div>
      </div>
    );
  }

  return (
    <div 
      className={`${sizeClasses[size]} animate-spin rounded-full border-2 border-current border-t-transparent`}
      role="status"
      aria-label="Loading"
    />
  );
}
