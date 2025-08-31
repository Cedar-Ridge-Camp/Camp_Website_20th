/**
 * Advanced spam protection for Cedar Ridge forms
 * Implements honeypot, Cloudflare Turnstile, and behavioral analysis
 */

// Honeypot field configuration
export const HONEYPOT_CONFIG = {
  fieldName: 'website', // Innocent-looking field name
  styles: {
    position: 'absolute',
    left: '-9999px',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    opacity: '0',
    tabIndex: -1,
    visibility: 'hidden'
  }
};

// Spam detection patterns and scoring
const SPAM_PATTERNS = [
  // Common spam keywords
  { pattern: /\b(viagra|cialis|casino|poker|lottery|winner|prize|free money)\b/i, score: 25 },
  { pattern: /\b(make money|work from home|guaranteed income|earn \$\d+)\b/i, score: 20 },
  { pattern: /\b(click here|limited time|act now|urgent|hurry)\b/i, score: 15 },
  { pattern: /\b(bitcoin|crypto|investment|forex|trading)\b/i, score: 15 },
  
  // Suspicious patterns
  { pattern: /[A-Z]{10,}/, score: 10 }, // Excessive caps
  { pattern: /(.)\1{4,}/, score: 15 }, // Repeated characters
  { pattern: /\d{10,}/, score: 10 }, // Long number sequences
  { pattern: /[!@#$%^&*]{3,}/, score: 12 }, // Special character clusters
  
  // URL patterns
  { pattern: /(http:\/\/|https:\/\/)[^\s]{30,}/g, score: 20 }, // Very long URLs
  { pattern: /bit\.ly|tinyurl|t\.co|short\.link/i, score: 15 }, // URL shorteners
  
  // Language patterns
  { pattern: /[^\x00-\x7F]{10,}/, score: 8 }, // Non-ASCII characters (could be legit)
  { pattern: /\b(seo|link building|backlink|page rank)\b/i, score: 25 },
  
  // Suspicious email patterns
  { pattern: /@(temp|10minute|guerrilla|throwaway)mail\./i, score: 30 },
  { pattern: /@\d+\w+\.(com|net|org)/i, score: 15 } // Numeric domains
];

// Behavioral analysis factors
const BEHAVIORAL_FACTORS = {
  // Time-based
  tooFast: { threshold: 3000, score: 20 }, // Filled form in under 3 seconds
  tooSlow: { threshold: 1800000, score: 5 }, // Took over 30 minutes
  
  // Interaction patterns
  noMouseMovement: { score: 10 },
  noKeyboardEvents: { score: 15 },
  suspiciousNavigation: { score: 12 },
  
  // Field patterns
  identicalFields: { score: 25 }, // Name = Email = Message
  randomText: { score: 20 }, // Keyboard mashing
  copiedText: { score: 15 } // All text pasted at once
};

/**
 * Comprehensive spam scoring function
 */
export function calculateSpamScore(formData: {
  [key: string]: any;
  submissionTime?: number;
  pageLoadTime?: number;
  mouseEvents?: number;
  keyboardEvents?: number;
  fieldFocusTime?: Record<string, number>;
}): {
  score: number;
  factors: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
} {
  let score = 0;
  const factors: string[] = [];
  
  // Text content analysis
  const textFields = Object.entries(formData)
    .filter(([key, value]) => typeof value === 'string' && 
             !['submissionTime', 'pageLoadTime', 'website'].includes(key))
    .map(([_, value]) => value as string);
  
  const allText = textFields.join(' ').toLowerCase();
  
  // Pattern matching
  for (const { pattern, score: patternScore } of SPAM_PATTERNS) {
    const matches = allText.match(pattern);
    if (matches) {
      score += patternScore * matches.length;
      factors.push(`Spam pattern detected: ${pattern.source}`);
    }
  }
  
  // Honeypot check
  if (formData.website && formData.website.trim()) {
    score += 50;
    factors.push('Honeypot field filled');
  }
  
  // Timing analysis
  if (formData.submissionTime && formData.pageLoadTime) {
    const fillTime = formData.submissionTime - formData.pageLoadTime;
    
    if (fillTime < BEHAVIORAL_FACTORS.tooFast.threshold) {
      score += BEHAVIORAL_FACTORS.tooFast.score;
      factors.push(`Form filled too quickly: ${fillTime}ms`);
    }
    
    if (fillTime > BEHAVIORAL_FACTORS.tooSlow.threshold) {
      score += BEHAVIORAL_FACTORS.tooSlow.score;
      factors.push(`Form took too long: ${Math.round(fillTime / 60000)} minutes`);
    }
  }
  
  // Interaction analysis
  if (formData.mouseEvents === 0) {
    score += BEHAVIORAL_FACTORS.noMouseMovement.score;
    factors.push('No mouse movement detected');
  }
  
  if (formData.keyboardEvents === 0) {
    score += BEHAVIORAL_FACTORS.noKeyboardEvents.score;
    factors.push('No keyboard events detected');
  }
  
  // Field content analysis
  const uniqueValues = new Set(textFields.filter(text => text.length > 0));
  if (textFields.length > 1 && uniqueValues.size === 1) {
    score += BEHAVIORAL_FACTORS.identicalFields.score;
    factors.push('All fields contain identical content');
  }
  
  // Random text detection
  for (const text of textFields) {
    if (isRandomText(text)) {
      score += BEHAVIORAL_FACTORS.randomText.score;
      factors.push('Random text detected');
    }
  }
  
  // Email validation
  if (formData.email) {
    const emailScore = validateEmailQuality(formData.email);
    score += emailScore.score;
    factors.push(...emailScore.factors);
  }
  
  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (score >= 70) riskLevel = 'critical';
  else if (score >= 40) riskLevel = 'high';
  else if (score >= 20) riskLevel = 'medium';
  else riskLevel = 'low';
  
  return { score, factors, riskLevel };
}

/**
 * Detect random/gibberish text
 */
function isRandomText(text: string): boolean {
  if (text.length < 10) return false;
  
  // Check for keyboard patterns
  const keyboardPatterns = [
    /qwerty|asdf|zxcv/i,
    /123456|abcdef/i,
    /(.)\1{3,}/, // Repeated characters
    /^[aeiou]{5,}$/i, // Too many vowels
    /^[bcdfghjklmnpqrstvwxyz]{8,}$/i // Too many consonants
  ];
  
  return keyboardPatterns.some(pattern => pattern.test(text));
}

/**
 * Validate email quality and detect suspicious patterns
 */
function validateEmailQuality(email: string): { score: number; factors: string[] } {
  let score = 0;
  const factors: string[] = [];
  
  // Temporary email domains
  const tempDomains = [
    '10minutemail.com', 'guerrillamail.com', 'tempmail.org',
    'throwaway.email', 'temp-mail.org', 'mailinator.com'
  ];
  
  const domain = email.split('@')[1]?.toLowerCase();
  if (domain && tempDomains.includes(domain)) {
    score += 30;
    factors.push('Temporary email domain');
  }
  
  // Suspicious patterns
  if (/\d{5,}/.test(email)) {
    score += 10;
    factors.push('Email contains long number sequence');
  }
  
  if (/[+]{2,}/.test(email)) {
    score += 15;
    factors.push('Email contains multiple plus signs');
  }
  
  // Check for common patterns
  if (/noreply|no-reply|donotreply/i.test(email)) {
    score += 25;
    factors.push('Email appears to be a system address');
  }
  
  return { score, factors };
}

/**
 * Cloudflare Turnstile integration
 */
export interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

export async function verifyTurnstile(token: string, ip?: string): Promise<{
  success: boolean;
  error?: string;
  score?: number;
}> {
  if (!process.env.TURNSTILE_SECRET_KEY) {
    console.warn('Turnstile secret key not configured');
    return { success: true }; // Allow requests if not configured
  }
  
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY,
        response: token,
        ...(ip && { remoteip: ip })
      })
    });
    
    const result: TurnstileResponse = await response.json();
    
    if (!result.success) {
      const errors = result['error-codes'] || ['unknown-error'];
      return {
        success: false,
        error: `Turnstile verification failed: ${errors.join(', ')}`
      };
    }
    
    return { success: true, score: 0 }; // Successful verification
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return {
      success: false,
      error: 'Failed to verify captcha'
    };
  }
}

/**
 * Client-side behavior tracking
 */
export const BehaviorTracker = {
  startTime: 0,
  mouseEvents: 0,
  keyboardEvents: 0,
  fieldFocusTime: {} as Record<string, number>,
  
  init() {
    this.startTime = Date.now();
    this.setupEventListeners();
  },
  
  setupEventListeners() {
    // Mouse movement tracking
    document.addEventListener('mousemove', () => {
      this.mouseEvents++;
    }, { passive: true });
    
    // Keyboard event tracking
    document.addEventListener('keydown', () => {
      this.keyboardEvents++;
    }, { passive: true });
    
    // Focus time tracking
    document.querySelectorAll('input, textarea').forEach(field => {
      let focusStartTime: number;
      
      field.addEventListener('focus', () => {
        focusStartTime = Date.now();
      });
      
      field.addEventListener('blur', () => {
        if (focusStartTime) {
          const fieldName = (field as HTMLInputElement).name || (field as HTMLInputElement).id;
          this.fieldFocusTime[fieldName] = Date.now() - focusStartTime;
        }
      });
    });
  },
  
  getMetrics() {
    return {
      submissionTime: Date.now(),
      pageLoadTime: this.startTime,
      mouseEvents: this.mouseEvents,
      keyboardEvents: this.keyboardEvents,
      fieldFocusTime: this.fieldFocusTime
    };
  }
};

/**
 * Enhanced form validation with spam protection
 */
export async function validateFormSubmission(
  formData: any,
  turnstileToken?: string,
  clientIP?: string
): Promise<{
  isValid: boolean;
  spamScore: number;
  riskLevel: string;
  errors: string[];
  shouldBlock: boolean;
}> {
  const errors: string[] = [];
  let shouldBlock = false;
  
  // Spam scoring
  const spamAnalysis = calculateSpamScore(formData);
  
  // Turnstile verification
  if (turnstileToken) {
    const turnstileResult = await verifyTurnstile(turnstileToken, clientIP);
    if (!turnstileResult.success) {
      errors.push(turnstileResult.error || 'Captcha verification failed');
      shouldBlock = true;
    }
  }
  
  // Determine if submission should be blocked
  if (spamAnalysis.riskLevel === 'critical') {
    shouldBlock = true;
    errors.push('Submission blocked by spam filter');
  } else if (spamAnalysis.riskLevel === 'high') {
    // Could implement manual review queue here
    errors.push('Submission flagged for manual review');
  }
  
  return {
    isValid: errors.length === 0 && !shouldBlock,
    spamScore: spamAnalysis.score,
    riskLevel: spamAnalysis.riskLevel,
    errors,
    shouldBlock
  };
}

/**
 * Log spam attempts for analysis
 */
export function logSpamAttempt(
  formData: any,
  spamScore: number,
  factors: string[],
  clientIP?: string
) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    ip: clientIP || 'unknown',
    spamScore,
    factors,
    formData: {
      // Log sanitized form data (remove sensitive info)
      name: formData.name?.substring(0, 50),
      email: formData.email,
      subject: formData.subject?.substring(0, 100),
      messageLength: formData.message?.length || 0,
      website: formData.website // Honeypot field
    },
    riskLevel: spamScore >= 70 ? 'critical' : spamScore >= 40 ? 'high' : 'medium'
  };
  
  console.warn('🛡️ Spam attempt logged:', JSON.stringify(logEntry));
  
  // In production, send to monitoring service
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to monitoring/analytics service
    // await sendToSecurityMonitoring(logEntry);
  }
}
