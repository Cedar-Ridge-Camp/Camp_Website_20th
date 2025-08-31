/**
 * Accessibility testing utilities and validation helpers
 * Runtime checks for WCAG 2.2 AA compliance
 */

// Accessibility audit results interface
interface A11yAuditResult {
  passed: boolean;
  errors: Array<{
    rule: string;
    message: string;
    element?: HTMLElement;
    severity: 'error' | 'warning' | 'info';
  }>;
  warnings: string[];
  score: number; // 0-100
}

/**
 * Runs a comprehensive accessibility audit
 * Only active in development mode for performance
 */
export function runAccessibilityAudit(): A11yAuditResult {
  if (typeof window === 'undefined' || process.env.NODE_ENV === 'production') {
    return { passed: true, errors: [], warnings: [], score: 100 };
  }

  const errors: A11yAuditResult['errors'] = [];
  const warnings: string[] = [];
  
  // Check semantic HTML structure
  errors.push(...checkSemanticStructure());
  
  // Check color contrast
  errors.push(...checkColorContrast());
  
  // Check focus management
  errors.push(...checkFocusManagement());
  
  // Check form accessibility
  errors.push(...checkFormAccessibility());
  
  // Check image alt text
  errors.push(...checkImageAltText());
  
  // Check heading hierarchy
  errors.push(...checkHeadingHierarchy());
  
  // Check link accessibility
  errors.push(...checkLinkAccessibility());
  
  // Check ARIA attributes
  errors.push(...checkAriaAttributes());

  const errorCount = errors.filter(e => e.severity === 'error').length;
  const warningCount = errors.filter(e => e.severity === 'warning').length;
  
  // Calculate score (errors are weighted more heavily)
  const totalChecks = 50; // Approximate total number of checks
  const score = Math.max(0, Math.round(
    ((totalChecks - (errorCount * 2) - warningCount) / totalChecks) * 100
  ));

  return {
    passed: errorCount === 0,
    errors,
    warnings,
    score
  };
}

/**
 * Check semantic HTML structure and landmarks
 */
function checkSemanticStructure(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  // Check for main landmark
  const main = document.querySelector('main, [role="main"]');
  if (!main) {
    errors.push({
      rule: 'landmark-main',
      message: 'Page must have a main landmark',
      severity: 'error'
    });
  }
  
  // Check for navigation landmark
  const nav = document.querySelector('nav, [role="navigation"]');
  if (!nav) {
    errors.push({
      rule: 'landmark-navigation',
      message: 'Page should have a navigation landmark',
      severity: 'warning'
    });
  }
  
  // Check for skip links
  const skipLinks = document.querySelectorAll('.skip-link, [href^="#"][class*="skip"]');
  if (skipLinks.length === 0) {
    errors.push({
      rule: 'skip-links',
      message: 'Page should have skip navigation links',
      severity: 'warning'
    });
  }
  
  return errors;
}

/**
 * Check color contrast ratios
 */
function checkColorContrast(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  // Get all text elements
  const textElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, span, a, button, label, li');
  
  textElements.forEach((element) => {
    const styles = window.getComputedStyle(element as HTMLElement);
    const textColor = styles.color;
    const backgroundColor = styles.backgroundColor;
    
    // Skip if colors can't be determined
    if (!textColor || !backgroundColor || backgroundColor === 'rgba(0, 0, 0, 0)') {
      return;
    }
    
    const contrastRatio = calculateContrastRatio(textColor, backgroundColor);
    const fontSize = parseFloat(styles.fontSize);
    const fontWeight = styles.fontWeight;
    
    // Determine if it's large text (18pt+ or bold 14pt+)
    const isLargeText = fontSize >= 18 || (fontSize >= 14 && (fontWeight === 'bold' || parseInt(fontWeight) >= 700));
    const requiredRatio = isLargeText ? 3.0 : 4.5;
    
    if (contrastRatio < requiredRatio) {
      errors.push({
        rule: 'color-contrast',
        message: `Insufficient color contrast: ${contrastRatio.toFixed(2)}:1 (required: ${requiredRatio}:1)`,
        element: element as HTMLElement,
        severity: 'error'
      });
    }
  });
  
  return errors;
}

/**
 * Check focus management and keyboard accessibility
 */
function checkFocusManagement(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  // Check focusable elements have visible focus indicators
  const focusableElements = document.querySelectorAll(
    'a, button, input, textarea, select, [tabindex]:not([tabindex="-1"])'
  );
  
  focusableElements.forEach((element) => {
    const styles = window.getComputedStyle(element as HTMLElement);
    
    // Check if outline is completely disabled
    if (styles.outline === 'none' && !styles.boxShadow && !styles.borderColor.includes('rgb')) {
      errors.push({
        rule: 'focus-visible',
        message: 'Focusable element lacks visible focus indicator',
        element: element as HTMLElement,
        severity: 'error'
      });
    }
  });
  
  // Check for logical tab order
  const tabbableElements = Array.from(focusableElements).filter(el => {
    const tabIndex = (el as HTMLElement).tabIndex;
    return tabIndex >= 0;
  });
  
  // Look for elements with positive tabindex (usually problematic)
  const positiveTabIndex = tabbableElements.filter(el => (el as HTMLElement).tabIndex > 0);
  if (positiveTabIndex.length > 0) {
    errors.push({
      rule: 'tab-order',
      message: 'Avoid positive tabindex values - use document order instead',
      severity: 'warning'
    });
  }
  
  return errors;
}

/**
 * Check form accessibility
 */
function checkFormAccessibility(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  // Check form inputs have labels
  const inputs = document.querySelectorAll('input, textarea, select');
  inputs.forEach((input) => {
    const element = input as HTMLInputElement;
    const id = element.id;
    const label = id ? document.querySelector(`label[for="${id}"]`) : null;
    const ariaLabel = element.getAttribute('aria-label');
    const ariaLabelledby = element.getAttribute('aria-labelledby');
    
    if (!label && !ariaLabel && !ariaLabelledby) {
      errors.push({
        rule: 'form-labels',
        message: 'Form input missing accessible label',
        element: element,
        severity: 'error'
      });
    }
  });
  
  // Check required fields are properly marked
  const requiredInputs = document.querySelectorAll('input[required], textarea[required], select[required]');
  requiredInputs.forEach((input) => {
    const ariaRequired = input.getAttribute('aria-required');
    if (ariaRequired !== 'true') {
      errors.push({
        rule: 'required-fields',
        message: 'Required field should have aria-required="true"',
        element: input as HTMLElement,
        severity: 'warning'
      });
    }
  });
  
  return errors;
}

/**
 * Check image alt text
 */
function checkImageAltText(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  const images = document.querySelectorAll('img');
  images.forEach((img) => {
    const alt = img.getAttribute('alt');
    const role = img.getAttribute('role');
    
    // Check if image is decorative (alt="" or role="presentation")
    const isDecorative = alt === '' || role === 'presentation';
    
    if (!isDecorative && (!alt || alt.trim() === '')) {
      errors.push({
        rule: 'image-alt',
        message: 'Image missing alternative text',
        element: img,
        severity: 'error'
      });
    }
    
    // Check for redundant alt text
    if (alt && (alt.toLowerCase().includes('image') || alt.toLowerCase().includes('photo'))) {
      errors.push({
        rule: 'image-alt-redundant',
        message: 'Alt text should not include "image" or "photo"',
        element: img,
        severity: 'warning'
      });
    }
  });
  
  return errors;
}

/**
 * Check heading hierarchy
 */
function checkHeadingHierarchy(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
  let lastLevel = 0;
  
  headings.forEach((heading) => {
    const currentLevel = parseInt(heading.tagName.substring(1));
    
    // Check for skipped heading levels
    if (currentLevel > lastLevel + 1) {
      errors.push({
        rule: 'heading-hierarchy',
        message: `Heading level skipped from h${lastLevel} to h${currentLevel}`,
        element: heading as HTMLElement,
        severity: 'warning'
      });
    }
    
    lastLevel = currentLevel;
  });
  
  // Check for multiple h1 elements
  const h1Elements = document.querySelectorAll('h1');
  if (h1Elements.length > 1) {
    errors.push({
      rule: 'multiple-h1',
      message: 'Page should have only one h1 element',
      severity: 'warning'
    });
  }
  
  return errors;
}

/**
 * Check link accessibility
 */
function checkLinkAccessibility(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  const links = document.querySelectorAll('a[href]');
  links.forEach((link) => {
    const element = link as HTMLAnchorElement;
    const text = element.textContent?.trim();
    const ariaLabel = element.getAttribute('aria-label');
    
    // Check for empty links
    if (!text && !ariaLabel) {
      errors.push({
        rule: 'link-text',
        message: 'Link missing accessible text',
        element: element,
        severity: 'error'
      });
    }
    
    // Check for generic link text
    if (text && ['click here', 'read more', 'more', 'link'].includes(text.toLowerCase())) {
      errors.push({
        rule: 'link-text-generic',
        message: 'Link text should be descriptive',
        element: element,
        severity: 'warning'
      });
    }
    
    // Check external links have indication
    if (element.hostname && element.hostname !== window.location.hostname) {
      const hasExternalIndicator = ariaLabel?.includes('external') || 
        text?.includes('(external)') ||
        element.querySelector('[aria-hidden="true"]');
      
      if (!hasExternalIndicator) {
        errors.push({
          rule: 'external-links',
          message: 'External link should indicate it opens in new window/tab',
          element: element,
          severity: 'warning'
        });
      }
    }
  });
  
  return errors;
}

/**
 * Check ARIA attributes
 */
function checkAriaAttributes(): A11yAuditResult['errors'] {
  const errors: A11yAuditResult['errors'] = [];
  
  // Check for elements with aria-describedby that reference non-existent IDs
  const describedByElements = document.querySelectorAll('[aria-describedby]');
  describedByElements.forEach((element) => {
    const describedBy = element.getAttribute('aria-describedby');
    if (describedBy) {
      const ids = describedBy.split(' ');
      ids.forEach((id) => {
        if (!document.getElementById(id)) {
          errors.push({
            rule: 'aria-describedby',
            message: `aria-describedby references non-existent ID: ${id}`,
            element: element as HTMLElement,
            severity: 'error'
          });
        }
      });
    }
  });
  
  // Check for valid ARIA roles
  const elementsWithRoles = document.querySelectorAll('[role]');
  const validRoles = [
    'alert', 'alertdialog', 'application', 'article', 'banner', 'button',
    'cell', 'checkbox', 'columnheader', 'combobox', 'complementary',
    'contentinfo', 'definition', 'dialog', 'directory', 'document',
    'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading',
    'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main',
    'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox',
    'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation',
    'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup',
    'rowheader', 'scrollbar', 'search', 'searchbox', 'separator',
    'slider', 'spinbutton', 'status', 'switch', 'tab', 'table',
    'tablist', 'tabpanel', 'term', 'textbox', 'timer', 'toolbar',
    'tooltip', 'tree', 'treegrid', 'treeitem'
  ];
  
  elementsWithRoles.forEach((element) => {
    const role = element.getAttribute('role');
    if (role && !validRoles.includes(role)) {
      errors.push({
        rule: 'aria-roles',
        message: `Invalid ARIA role: ${role}`,
        element: element as HTMLElement,
        severity: 'error'
      });
    }
  });
  
  return errors;
}

/**
 * Calculate contrast ratio between two colors
 * Simplified implementation for basic checking
 */
function calculateContrastRatio(color1: string, color2: string): number {
  // This is a simplified implementation
  // In production, you'd want a more robust color parsing library
  
  const getLuminance = (color: string): number => {
    // Extract RGB values (simplified - assumes rgb format)
    const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!match) return 0.5; // Default fallback
    
    const [, r, g, b] = match.map(Number);
    
    // Convert to relative luminance
    const toLinear = (c: number) => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  };
  
  const l1 = getLuminance(color1);
  const l2 = getLuminance(color2);
  
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Log accessibility audit results to console
 */
export function logAccessibilityResults() {
  if (process.env.NODE_ENV !== 'development') return;
  
  const results = runAccessibilityAudit();
  
  console.group('🔍 Accessibility Audit Results');
  console.log(`Score: ${results.score}/100`);
  console.log(`Status: ${results.passed ? '✅ Passed' : '❌ Failed'}`);
  
  if (results.errors.length > 0) {
    console.group('❌ Errors');
    results.errors.forEach(error => {
      console.error(`${error.rule}: ${error.message}`, error.element);
    });
    console.groupEnd();
  }
  
  if (results.warnings.length > 0) {
    console.group('⚠️ Warnings');
    results.warnings.forEach(warning => {
      console.warn(warning);
    });
    console.groupEnd();
  }
  
  console.groupEnd();
  
  return results;
}

/**
 * Monitor accessibility in development
 */
export function monitorAccessibility() {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') return;
  
  // Run initial audit
  setTimeout(() => {
    logAccessibilityResults();
  }, 2000);
  
  // Monitor for DOM changes
  const observer = new MutationObserver(() => {
    // Debounce to avoid excessive checks
    clearTimeout((window as any).a11yCheckTimeout);
    (window as any).a11yCheckTimeout = setTimeout(() => {
      logAccessibilityResults();
    }, 1000);
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-label', 'aria-describedby', 'role', 'tabindex']
  });
}
