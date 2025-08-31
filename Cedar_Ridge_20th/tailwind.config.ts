import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      // Cedar Ridge brand colors mapped to CSS variables
      colors: {
        // Primary brand colors
        'cr-forest': 'var(--cr-forest)',
        'cr-sand': 'var(--cr-sand)',
        'cr-spruce': 'var(--cr-spruce)',
        'cr-copper': 'var(--cr-copper)',
        'cr-ink': 'var(--cr-ink)',
        'cr-cloud': 'var(--cr-cloud)',
        
        // Derived colors
        'cr-forest-6': 'var(--cr-forest-6)',
        'cr-copper-hover': 'var(--cr-copper-hover)',
        
        // Accessibility-enhanced colors
        'cr-forest-dark': 'var(--cr-forest-dark)',
        'cr-copper-dark': 'var(--cr-copper-dark)',
        'cr-error': 'var(--cr-error)',
        'cr-success': 'var(--cr-success)',
        'cr-warning': 'var(--cr-warning)',
        'cr-info': 'var(--cr-info)',
        
        // Semantic color mapping
        primary: 'var(--cr-forest)',
        secondary: 'var(--cr-spruce)',
        accent: 'var(--cr-copper)',
        neutral: 'var(--cr-sand)',
        'base-content': 'var(--cr-ink)',
        
        // State colors
        error: 'var(--cr-error)',
        success: 'var(--cr-success)',
        warning: 'var(--cr-warning)',
        info: 'var(--cr-info)'
      },
      
      // Typography mapped to CSS variables
      fontFamily: {
        heading: 'var(--font-heading)',
        body: 'var(--font-body)',
        sans: 'var(--font-body)',
        inter: ['Inter', 'system-ui', 'sans-serif']
      },
      
      // Spacing scale from design system
      spacing: {
        'xs': 'var(--space-xs)',
        'sm': 'var(--space-sm)', 
        'md': 'var(--space-md)',
        'lg': 'var(--space-lg)',
        'xl': 'var(--space-xl)',
        '2xl': 'var(--space-2xl)'
      },
      
      // Border radius from design system
      borderRadius: {
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)'
      },
      
      // Box shadows from design system
      boxShadow: {
        'sm': 'var(--shadow-sm)',
        'md': 'var(--shadow-md)',
        'lg': 'var(--shadow-lg)',
        'focus': '0 0 0 2px var(--cr-copper)'
      },
      
      // Animation durations from motion system
      transitionDuration: {
        'fast': 'var(--duration-fast)',
        'normal': 'var(--duration-normal)',
        'slow': 'var(--duration-slow)',
        'entrance': 'var(--duration-entrance)'
      },
      
      // Custom timing functions
      transitionTimingFunction: {
        'ease-in-out': 'var(--ease-in-out)',
        'ease-out': 'var(--ease-out)',
        'ease-in': 'var(--ease-in)',
        'bounce': 'var(--ease-bounce)'
      },
      
      // Layout utilities
      maxWidth: {
        'content': '65ch',
        'prose': '75ch',
        'container': '1280px'
      },
      
      // Responsive breakpoints optimized for performance
      screens: {
        'xs': '480px',
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1536px'
      },
      
      // Animation utilities
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'bounce-gentle': 'bounce 2s ease-in-out infinite',
        'fade-in': 'fadeIn var(--duration-entrance) var(--ease-out)',
        'slide-up': 'slideUp var(--duration-entrance) var(--ease-out)',
        'scale-in': 'scaleIn var(--duration-entrance) var(--ease-out)'
      },
      
      // Keyframes for custom animations
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { 
            opacity: '0', 
            transform: 'translateY(var(--translate-lg))' 
          },
          '100%': { 
            opacity: '1', 
            transform: 'translateY(0)' 
          }
        },
        scaleIn: {
          '0%': { 
            opacity: '0', 
            transform: 'scale(0.95)' 
          },
          '100%': { 
            opacity: '1', 
            transform: 'scale(1)' 
          }
        }
      },
      
      // Typography scale
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1.2' }],
        '6xl': ['3.75rem', { lineHeight: '1.1' }]
      },
      
      // Aspect ratios for media
      aspectRatio: {
        'hero': '16 / 9',
        'card': '4 / 3',
        'square': '1 / 1',
        'portrait': '3 / 4'
      }
    }
  },
  
  // Plugins for enhanced functionality
  plugins: [
    // Form styling plugin
    require('@tailwindcss/forms')({
      strategy: 'class' // Use .form-input class instead of global styles
    }),
    
    // Typography plugin for MDX content
    require('@tailwindcss/typography')({
      target: 'modern' // Use modern CSS features
    }),
    
    // Aspect ratio plugin
    require('@tailwindcss/aspect-ratio'),
    
    // Container queries (experimental)
    require('@tailwindcss/container-queries'),
    
    // Custom Cedar Ridge utilities
    function({ addUtilities, addComponents, theme }) {
      // Custom component classes
      addComponents({
        '.btn': {
          '@apply inline-flex items-center justify-center rounded-md border font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cr-copper focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed': {}
        },
        '.btn-primary': {
          '@apply btn bg-cr-copper text-white border-cr-copper hover:bg-cr-copper-hover hover:border-cr-copper-hover': {}
        },
        '.btn-secondary': {
          '@apply btn bg-transparent text-cr-forest border-cr-forest hover:bg-cr-forest hover:text-white': {}
        },
        '.btn-ghost': {
          '@apply btn bg-transparent text-cr-forest border-transparent hover:bg-cr-sand': {}
        },
        '.card': {
          '@apply rounded-lg border border-cr-forest-6 bg-white shadow-sm': {}
        },
        '.form-input': {
          '@apply block w-full rounded-md border-cr-forest-6 shadow-sm focus:border-cr-copper focus:ring-cr-copper sm:text-sm': {}
        }
      });
      
      // Custom utility classes
      addUtilities({
        '.text-balance': {
          'text-wrap': 'balance'
        },
        '.text-pretty': {
          'text-wrap': 'pretty'
        },
        '.gpu-accelerated': {
          'transform': 'translateZ(0)',
          'will-change': 'transform, opacity',
          'backface-visibility': 'hidden'
        },
        '.motion-safe': {
          '@media (prefers-reduced-motion: no-preference)': {
            'transition-property': 'all',
            'transition-timing-function': 'cubic-bezier(0.4, 0, 0.2, 1)',
            'transition-duration': '150ms'
          }
        }
      });
    }
  ],
  
  // Optimize for production
  future: {
    hoverOnlyWhenSupported: true
  },
  
  // Dark mode configuration (optional for future enhancement)
  darkMode: ['class', '[data-theme="dark"]'],
  
  // Purge configuration for smaller bundle size
  safelist: [
    // Preserve motion classes that are added dynamically
    'motion-base',
    'scroll-reveal',
    'is-visible',
    'timeline-step',
    'card-parallax',
    'motion-feedback',
    // Preserve state classes
    'aria-expanded',
    'aria-selected',
    'data-[state=open]',
    'data-[state=closed]'
  ]
};

export default config;
