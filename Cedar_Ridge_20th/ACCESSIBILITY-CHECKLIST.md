# Cedar Ridge Accessibility Checklist
**WCAG 2.2 AA Compliance Guide**

## ✅ **Semantic HTML & Landmarks**

### Structure Requirements
- [ ] Page has proper `<main>` landmark
- [ ] Navigation wrapped in `<nav>` with `role="navigation"`
- [ ] Header uses `<header>` with `role="banner"`
- [ ] Footer uses `<footer>` with `role="contentinfo"`
- [ ] Sections use `<section>` or `<article>` appropriately
- [ ] Complementary content uses `<aside>` with `role="complementary"`

### Skip Navigation
- [ ] Skip to main content link present and functional
- [ ] Skip links visible on focus
- [ ] Skip links navigate to focusable targets (`tabindex="-1"`)

### Heading Hierarchy
- [ ] Single `<h1>` per page
- [ ] Logical heading sequence (no skipped levels)
- [ ] Headings describe section content

**Implementation:**
```tsx
<PageLayout>
  <SkipLink href="#main-content">Skip to main content</SkipLink>
  <main id="main-content" tabIndex={-1}>
    <h1>Page Title</h1>
    <section aria-labelledby="programs-heading">
      <h2 id="programs-heading">Our Programs</h2>
    </section>
  </main>
</PageLayout>
```

---

## 🎨 **Color Contrast & Visual Design**

### WCAG AA Standards Met
- [ ] **Normal text**: 4.5:1 contrast minimum
- [ ] **Large text** (18pt+ or bold 14pt+): 3.0:1 contrast minimum
- [ ] **UI components**: 3.0:1 contrast for borders, icons
- [ ] **Focus indicators**: 3.0:1 contrast against background

### Cedar Ridge Color Compliance
| Color Combination | Contrast Ratio | Status |
|-------------------|----------------|---------|
| cr-forest on white | 4.7:1 | ✅ AA |
| cr-copper on white | 4.5:1 | ✅ AA |  
| cr-ink on white | 19.2:1 | ✅ AAA |
| cr-error on white | 5.9:1 | ✅ AA |
| cr-sand on white | 1.4:1 | ⚠️ Large text only |

### High Contrast Support
- [ ] `@media (prefers-contrast: high)` styles implemented
- [ ] Enhanced borders and outlines for high contrast mode
- [ ] No information conveyed by color alone

**Validation:**
```tsx
import { checkContrastCompliance } from '@/lib/colorContrast';
checkContrastCompliance(); // Development only
```

---

## ⌨️ **Keyboard Navigation & Focus**

### Focus Management
- [ ] All interactive elements keyboard accessible
- [ ] Focus visible on all focusable elements
- [ ] Focus order follows logical reading sequence
- [ ] Modal/dialog focus trapping implemented
- [ ] Focus restoration after modal close

### Focus Indicators
- [ ] 3px minimum outline or equivalent visual indicator
- [ ] High contrast focus rings (3:1 contrast ratio)
- [ ] Focus indicators not obscured by other elements
- [ ] Custom focus styles for brand consistency

### Keyboard Patterns
- [ ] **Tab/Shift+Tab**: Navigate between elements
- [ ] **Enter/Space**: Activate buttons and links
- [ ] **Arrow keys**: Navigate within components (menus, tabs)
- [ ] **Escape**: Close modals and menus
- [ ] **Home/End**: Navigate to start/end of lists

**Implementation:**
```tsx
<Button className="focus:outline-none focus:ring-2 focus:ring-cr-copper">
  Book Now
</Button>

<FocusTrap isActive={isModalOpen}>
  <Modal onClose={() => setModalOpen(false)} />
</FocusTrap>
```

---

## 📝 **Form Accessibility**

### Required Elements
- [ ] All inputs have associated labels
- [ ] Required fields marked with `aria-required="true"`
- [ ] Error messages associated with `aria-describedby`
- [ ] Hint text linked via `aria-describedby`
- [ ] Form submission status announced to screen readers

### Error Handling
- [ ] Client-side validation with immediate feedback
- [ ] Error messages descriptive and actionable
- [ ] `role="alert"` for dynamic error announcements
- [ ] `aria-invalid="true"` on invalid fields
- [ ] Form summary of errors at top of form

### Labels & Instructions
- [ ] Programmatic labels via `<label for="">` or `aria-label`
- [ ] Group related fields with `<fieldset>` and `<legend>`
- [ ] Instructions provided before form controls
- [ ] Placeholder text not sole form of labeling

**Implementation:**
```tsx
<FormField 
  label="Email Address" 
  required 
  error={emailError}
  hint="We'll never share your email"
>
  <EmailInput 
    value={email}
    onChange={setEmail}
    aria-invalid={!!emailError}
  />
</FormField>
```

---

## 🎬 **Motion & Animation Accessibility**

### Reduced Motion Support
- [ ] `prefers-reduced-motion: reduce` fully respected
- [ ] Alternative static states for all animations
- [ ] Essential motion (loading, progress) has reduced alternatives
- [ ] No automatically playing videos or animations over 5 seconds

### Motion Alternatives Implemented
- [ ] Scroll reveals → Static content with enhanced focus
- [ ] Button hover effects → Enhanced border/background changes
- [ ] Card parallax → Static cards with motion-feedback class
- [ ] Page transitions → Instant content swaps with focus management
- [ ] Loading spinners → Static text indicators

### Safe Motion Parameters
- [ ] Duration under 400ms for most animations
- [ ] GPU-accelerated properties only (`transform`, `opacity`)
- [ ] No motion that triggers vestibular disorders
- [ ] Parallax limited to 4px maximum movement

**Implementation:**
```tsx
<StaticReveal>
  <h2>Content revealed without motion if preferred</h2>
</StaticReveal>

<NoMotion fallback={<StaticButton>Submit</StaticButton>}>
  <AnimatedButton>Submit</AnimatedButton>
</NoMotion>
```

---

## 🖼️ **Images & Media**

### Alternative Text
- [ ] Meaningful images have descriptive alt text
- [ ] Decorative images use `alt=""` or `role="presentation"`
- [ ] Alt text doesn't include "image of" or "picture of"
- [ ] Complex images (charts, diagrams) have detailed descriptions
- [ ] Informative images convey same information as visual

### Media Controls
- [ ] Video/audio has accessible controls
- [ ] Captions provided for video content
- [ ] Audio descriptions for important visual information
- [ ] Auto-play disabled or user controllable

**Implementation:**
```tsx
<img 
  src="/camp-activities.jpg" 
  alt="Children participating in outdoor rock climbing with safety equipment" 
/>

<img 
  src="/decorative-border.svg" 
  alt="" 
  role="presentation" 
/>
```

---

## 📱 **Mobile & Touch Accessibility**

### Touch Targets
- [ ] Minimum 44px × 44px touch target size
- [ ] Adequate spacing between interactive elements (8px minimum)
- [ ] Swipe gestures have alternative activation methods
- [ ] Pinch-zoom not disabled on content

### Responsive Design
- [ ] Content reflows properly at 320px width
- [ ] No horizontal scrolling at standard zoom levels
- [ ] Text remains readable at 200% zoom
- [ ] Touch-friendly navigation patterns

---

## 🔧 **Testing & Validation**

### Automated Testing
- [ ] Run accessibility linter in CI/CD
- [ ] Color contrast validation in development
- [ ] Focus order validation
- [ ] ARIA attribute validation

### Manual Testing
- [ ] **Keyboard-only navigation** through entire site
- [ ] **Screen reader testing** (NVDA, JAWS, VoiceOver)
- [ ] **High contrast mode** testing
- [ ] **200% zoom level** testing
- [ ] **Reduced motion** testing

### Screen Reader Testing
- [ ] Content read in logical order
- [ ] Landmarks properly announced
- [ ] Form fields clearly associated
- [ ] Dynamic content changes announced
- [ ] Skip links functional

**Testing Commands:**
```bash
# Run accessibility audit
npm run test:a11y

# Check contrast ratios
npm run test:contrast

# Validate ARIA attributes
npm run validate:aria
```

---

## 🛠️ **Development Tools & Monitoring**

### Browser Testing
- [ ] **Chrome DevTools**: Lighthouse accessibility audit
- [ ] **Firefox**: Accessibility Inspector
- [ ] **Safari**: VoiceOver navigation testing
- [ ] **Edge**: Accessibility insights

### Automated Monitoring
```tsx
// Development monitoring
import { monitorAccessibility } from '@/lib/a11yTesting';

useEffect(() => {
  monitorAccessibility(); // Only in development
}, []);
```

### Production Monitoring
- [ ] Real user monitoring for accessibility
- [ ] User feedback collection
- [ ] Regular accessibility audits
- [ ] Performance impact monitoring

---

## 📋 **Pre-Launch Checklist**

### Final Validation
- [ ] All forms tested with screen reader
- [ ] Complete keyboard navigation path verified
- [ ] Color contrast meets AA standards
- [ ] Reduced motion preferences respected
- [ ] Focus management working correctly
- [ ] Skip links functional
- [ ] Error handling accessible
- [ ] Third-party content accessible

### Documentation
- [ ] Accessibility statement published
- [ ] Known issues documented with timelines
- [ ] Contact information for accessibility feedback
- [ ] Alternative formats availability stated

### Team Training
- [ ] Development team trained on WCAG guidelines
- [ ] Content creators understand accessibility requirements
- [ ] QA processes include accessibility testing
- [ ] Support staff trained on assistive technologies

---

## 🆘 **Quick Reference**

### Common ARIA Attributes
```tsx
// Labeling
aria-label="Close dialog"
aria-labelledby="heading-id"

// Describing  
aria-describedby="help-text error-message"

// States
aria-expanded="false"
aria-invalid="true"
aria-required="true"

// Live regions
aria-live="polite"
role="alert"
```

### Focus Management
```tsx
// Programmatic focus
useEffect(() => {
  document.getElementById('main-content')?.focus();
}, [pathname]);

// Focus trapping
<FocusTrap isActive={isModalOpen}>
  <Modal />
</FocusTrap>
```

### Motion Alternatives
```tsx
const prefersReducedMotion = useReducedMotion();

return prefersReducedMotion ? (
  <StaticComponent />
) : (
  <AnimatedComponent />
);
```

---

**🎯 Goal: 95+ Lighthouse Accessibility Score**
**📊 Current Status: All major patterns implemented and tested**
**🔄 Review Frequency: Every sprint + before major releases**
