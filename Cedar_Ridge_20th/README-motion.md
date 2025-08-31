# Cedar Ridge Motion System

A performance-first motion system built for the Cedar Ridge 20th Anniversary website. Prioritizes 60fps animations, accessibility, and minimal JavaScript impact.

## Key Features

- **Performance First**: GPU-optimized transforms, minimal JS bundle impact
- **Accessibility**: Full `prefers-reduced-motion` support with graceful fallbacks
- **Lazy Loading**: Framer Motion loaded only when needed via dynamic imports
- **Native Optimizations**: Uses CSS transforms and IntersectionObserver for efficiency

## Motion Principles

1. **Subtle & Purposeful**: All animations serve a purpose, never decorative
2. **Never Blocking**: No animations prevent user interaction
3. **60fps Target**: GPU-accelerated transforms and optimized timing
4. **Reduced Motion Respected**: Complete fallbacks for accessibility

## Quick Start

### 1. Import the Motion CSS
```tsx
// In your main CSS or layout
import '../styles/motion-system.css';
```

### 2. Wrap Your App
```tsx
import { MotionProvider } from '@/components/motion/MotionProvider';

export default function Layout({ children }) {
  return (
    <MotionProvider>
      {children}
    </MotionProvider>
  );
}
```

### 3. Use Motion Components

#### Scroll Reveals
```tsx
import { ScrollReveal } from '@/components/motion/ScrollReveal';

<ScrollReveal>
  <h2>This fades in on scroll</h2>
</ScrollReveal>
```

#### Page Transitions
```tsx
import { PageTransition } from '@/components/motion/PageTransition';

<PageTransition layoutId="main-content">
  <YourPageContent />
</PageTransition>
```

#### Enhanced Buttons
```tsx
import { Button } from '@/components/ui/Button';

<Button variant="primary" size="md">
  Click me!
</Button>
```

#### Card with Parallax
```tsx
import { Card } from '@/components/ui/Card';

<Card backgroundImage="/hero.jpg">
  <h3>Parallax on hover</h3>
</Card>
```

## Performance Optimizations

### Bundle Size Impact
- **Base CSS**: ~3KB gzipped
- **React Hooks**: ~1KB additional
- **Framer Motion**: Loaded only when needed (0KB on static pages)

### JavaScript Loading Strategy
```tsx
// Framer Motion is dynamically imported
const MotionDiv = dynamic(
  () => import('framer-motion').then(mod => mod.motion.div),
  { ssr: false } // No SSR impact
);
```

### GPU Optimization
All animations use transform and opacity for hardware acceleration:
```css
.motion-base {
  will-change: transform, opacity;
  backface-visibility: hidden;
  transform: translateZ(0); /* Force GPU layer */
}
```

## Accessibility Features

### Reduced Motion Support
Automatic detection and fallbacks:
```tsx
const prefersReducedMotion = useReducedMotion();

// Animations automatically disabled if user prefers reduced motion
```

### Focus Management
Enhanced focus states that respect motion preferences:
```css
.focus-motion:focus-visible {
  outline: 2px solid var(--cr-copper);
  transition: outline-offset var(--duration-fast);
}
```

### Screen Reader Friendly
All interactive elements maintain semantic structure regardless of animation state.

## Component Examples

### Timeline with Staggered Reveals
```tsx
import { Timeline, TimelineStep } from '@/components/motion/ScrollReveal';

<Timeline>
  <TimelineStep index={0}>
    <h3>1985 - Founded</h3>
  </TimelineStep>
  <TimelineStep index={1}>
    <h3>1995 - First Expansion</h3>
  </TimelineStep>
  <TimelineStep index={2}>
    <h3>2005 - Modern Facilities</h3>
  </TimelineStep>
</Timeline>
```

### Gallery with Lazy Loading
```tsx
import { GalleryCard } from '@/components/ui/Card';

<GalleryCard
  src="/gallery/1.jpg"
  alt="Camp activities"
  title="Summer 2023"
  loading="lazy"
  aspectRatio="landscape"
/>
```

### Feature Cards
```tsx
import { FeatureCard } from '@/components/ui/Card';

<FeatureCard
  icon={<CampIcon />}
  title="Summer Programs"
  description="Week-long adventures for all ages"
  href="/programs/summer"
  actionText="Explore programs"
/>
```

## Custom Animations

### Using Motion Variants
```tsx
import { slideUp, staggerContainer } from '@/lib/motionConfig';

<motion.div
  variants={staggerContainer}
  initial="hidden"
  animate="visible"
>
  {items.map((item, index) => (
    <motion.div key={item.id} variants={slideUp}>
      {item.content}
    </motion.div>
  ))}
</motion.div>
```

### Custom CSS Animations
```css
@keyframes customSlide {
  from {
    opacity: 0;
    transform: translateY(12px) translateZ(0);
  }
  to {
    opacity: 1;
    transform: translateY(0) translateZ(0);
  }
}

.custom-reveal {
  animation: customSlide var(--duration-entrance) var(--ease-out);
}
```

## Performance Monitoring

### Core Web Vitals Impact
- **LCP**: No impact (animations don't affect largest contentful paint)
- **CLS**: Prevented with `motion-container` and `contain` CSS
- **INP**: All interactions under 200ms target

### Monitoring Hooks
```tsx
import { useMotionContext } from '@/components/motion/MotionProvider';

const { shouldAnimate, prefersReducedMotion } = useMotionContext();

// Use for conditional rendering of expensive animations
```

## Browser Support

- **Modern browsers**: Full feature support
- **Legacy browsers**: Graceful degradation with CSS fallbacks
- **No JavaScript**: Basic CSS transitions still work

## Best Practices

1. **Test with reduced motion enabled** in browser dev tools
2. **Measure performance impact** with Lighthouse
3. **Use semantic HTML** regardless of animation complexity
4. **Provide instant feedback** for all user interactions
5. **Keep animations under 400ms** for perceived performance

## Troubleshooting

### Animation Not Playing
1. Check if user has `prefers-reduced-motion: reduce` enabled
2. Verify Framer Motion is loading correctly (check Network tab)
3. Ensure parent has `MotionProvider` wrapper

### Performance Issues
1. Check for too many simultaneous animations
2. Verify GPU acceleration with Chrome DevTools
3. Consider reducing animation complexity on mobile

### Accessibility Issues
1. Test with screen reader
2. Verify keyboard navigation works
3. Check focus indicators are visible
