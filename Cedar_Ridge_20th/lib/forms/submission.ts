/**
 * Form submission handlers with spam filtering and queue management
 * Supports both external services (Fillout/Tally) and in-house solutions
 */
import { z } from 'zod';
import type { FormResult, ContactFormData, ProgramInquiryData, NewsletterData } from './validation';

// Rate limiting configuration
const RATE_LIMITS = {
  contactForm: { requests: 3, window: 60 * 1000 }, // 3 requests per minute
  programInquiry: { requests: 1, window: 5 * 60 * 1000 }, // 1 request per 5 minutes
  newsletter: { requests: 1, window: 60 * 1000 } // 1 request per minute
};

// In-memory rate limiting (use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Spam detection patterns
const SPAM_PATTERNS = [
  /\b(viagra|cialis|casino|poker|lottery|winner)\b/i,
  /\b(make money|work from home|guaranteed income)\b/i,
  /\b(click here|limited time|act now|urgent)\b/i,
  /(http:\/\/|https:\/\/)[^\s]{20,}/g // Long URLs
];

// Suspicious behavior indicators
const SUSPICIOUS_INDICATORS = [
  { pattern: /(.)\1{4,}/, score: 10 }, // Repeated characters
  { pattern: /[A-Z]{10,}/, score: 5 }, // All caps
  { pattern: /\d{10,}/, score: 5 }, // Long number sequences
  { pattern: /[!@#$%^&*]{3,}/, score: 8 } // Special character clusters
];

/**
 * Rate limiting check
 */
function checkRateLimit(identifier: string, formType: keyof typeof RATE_LIMITS): boolean {
  const limit = RATE_LIMITS[formType];
  const now = Date.now();
  const key = `${formType}:${identifier}`;
  
  const existing = rateLimitStore.get(key);
  
  if (!existing || now > existing.resetTime) {
    // Reset or first request
    rateLimitStore.set(key, { count: 1, resetTime: now + limit.window });
    return true;
  }
  
  if (existing.count >= limit.requests) {
    return false; // Rate limit exceeded
  }
  
  // Increment count
  existing.count++;
  rateLimitStore.set(key, existing);
  return true;
}

/**
 * Spam detection scoring
 */
function calculateSpamScore(data: Record<string, any>): number {
  let score = 0;
  const textFields = Object.values(data).filter(val => typeof val === 'string').join(' ');
  
  // Check for spam patterns
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(textFields)) {
      score += 20;
    }
  }
  
  // Check for suspicious indicators
  for (const indicator of SUSPICIOUS_INDICATORS) {
    const matches = textFields.match(indicator.pattern);
    if (matches) {
      score += indicator.score * matches.length;
    }
  }
  
  // Check submission speed (if provided)
  if (data.submissionTime && data.pageLoadTime) {
    const fillTime = data.submissionTime - data.pageLoadTime;
    if (fillTime < 5000) { // Less than 5 seconds to fill form
      score += 15;
    }
  }
  
  // Check honeypot field
  if (data.website && data.website.trim()) {
    score += 50; // Immediate high score for honeypot trigger
  }
  
  return score;
}

/**
 * Queue management for form submissions
 */
class SubmissionQueue {
  private queue: Array<{
    id: string;
    type: string;
    data: any;
    timestamp: number;
    retries: number;
  }> = [];
  
  private processing = false;
  private maxRetries = 3;
  
  async add(type: string, data: any): Promise<string> {
    const id = `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    this.queue.push({
      id,
      type,
      data,
      timestamp: Date.now(),
      retries: 0
    });
    
    // Start processing if not already running
    if (!this.processing) {
      this.processQueue();
    }
    
    return id;
  }
  
  private async processQueue() {
    this.processing = true;
    
    while (this.queue.length > 0) {
      const item = this.queue.shift()!;
      
      try {
        await this.processSubmission(item);
        console.log(`✅ Processed submission ${item.id}`);
      } catch (error) {
        console.error(`❌ Failed to process submission ${item.id}:`, error);
        
        // Retry logic
        if (item.retries < this.maxRetries) {
          item.retries++;
          item.timestamp = Date.now() + (item.retries * 5000); // Exponential backoff
          this.queue.push(item);
          console.log(`🔄 Retrying submission ${item.id} (attempt ${item.retries + 1})`);
        } else {
          console.error(`💀 Giving up on submission ${item.id} after ${this.maxRetries} retries`);
          // Could send to dead letter queue or alert admins
        }
      }
      
      // Small delay between processing
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    this.processing = false;
  }
  
  private async processSubmission(item: any) {
    switch (item.type) {
      case 'contact':
        return await submitToExternalService('contact', item.data);
      case 'program-inquiry':
        return await submitToExternalService('program', item.data);
      case 'newsletter':
        return await submitToExternalService('newsletter', item.data);
      default:
        throw new Error(`Unknown submission type: ${item.type}`);
    }
  }
}

const submissionQueue = new SubmissionQueue();

/**
 * External service submission (Fillout/Tally)
 */
async function submitToExternalService(formType: string, data: any): Promise<void> {
  const endpoints = {
    contact: process.env.FILLOUT_CONTACT_WEBHOOK,
    program: process.env.FILLOUT_PROGRAM_WEBHOOK,
    newsletter: process.env.TALLY_NEWSLETTER_WEBHOOK
  };
  
  const endpoint = endpoints[formType as keyof typeof endpoints];
  if (!endpoint) {
    throw new Error(`No endpoint configured for form type: ${formType}`);
  }
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Cedar Ridge Website v1.0'
    },
    body: JSON.stringify({
      ...data,
      source: 'cedar-ridge-website',
      timestamp: new Date().toISOString(),
      userAgent: data.userAgent || 'unknown'
    })
  });
  
  if (!response.ok) {
    throw new Error(`External service error: ${response.status} ${response.statusText}`);
  }
}

/**
 * In-house submission handler (alternative to external services)
 */
async function submitToDatabase(formType: string, data: any): Promise<void> {
  // This would integrate with Cloudflare D1 or Supabase
  // For now, we'll simulate the structure
  
  const submission = {
    id: `${formType}-${Date.now()}`,
    type: formType,
    data: JSON.stringify(data),
    created_at: new Date().toISOString(),
    processed: false,
    spam_score: calculateSpamScore(data)
  };
  
  // Example integration with Cloudflare D1
  if (process.env.CLOUDFLARE_D1_DATABASE_ID) {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/d1/database/${process.env.CLOUDFLARE_D1_DATABASE_ID}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        sql: 'INSERT INTO form_submissions (id, type, data, created_at, processed, spam_score) VALUES (?, ?, ?, ?, ?, ?)',
        params: [submission.id, submission.type, submission.data, submission.created_at, submission.processed, submission.spam_score]
      })
    });
    
    if (!response.ok) {
      throw new Error(`Database error: ${response.status}`);
    }
  }
  
  // Example integration with Supabase
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/form_submissions`, {
      method: 'POST',
      headers: {
        'apikey': process.env.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(submission)
    });
    
    if (!response.ok) {
      throw new Error(`Supabase error: ${response.status}`);
    }
  }
}

/**
 * Main form submission handler
 */
export async function submitForm(
  formType: 'contact' | 'program-inquiry' | 'newsletter',
  data: any,
  userIdentifier: string // IP address or session ID
): Promise<FormResult> {
  try {
    // Rate limiting check
    if (!checkRateLimit(userIdentifier, formType === 'program-inquiry' ? 'programInquiry' : formType as keyof typeof RATE_LIMITS)) {
      return {
        success: false,
        message: 'Too many requests. Please wait before submitting again.'
      };
    }
    
    // Spam detection
    const spamScore = calculateSpamScore(data);
    if (spamScore > 30) {
      console.warn(`High spam score (${spamScore}) for submission from ${userIdentifier}`);
      
      // For very high scores, reject immediately
      if (spamScore > 50) {
        return {
          success: false,
          message: 'Submission rejected by spam filter.'
        };
      }
    }
    
    // Add to processing queue
    const submissionId = await submissionQueue.add(formType, {
      ...data,
      userIdentifier,
      spamScore,
      submittedAt: new Date().toISOString()
    });
    
    // Send confirmation email (if configured)
    if (data.email && process.env.RESEND_API_KEY) {
      await sendConfirmationEmail(formType, data.email, data.name || 'Friend');
    }
    
    return {
      success: true,
      message: getSuccessMessage(formType),
      data: { submissionId }
    };
    
  } catch (error) {
    console.error('Form submission error:', error);
    
    return {
      success: false,
      message: 'An error occurred while processing your submission. Please try again or contact us directly.'
    };
  }
}

/**
 * Send confirmation emails
 */
async function sendConfirmationEmail(
  formType: string,
  email: string,
  name: string
): Promise<void> {
  const templates = {
    contact: {
      subject: 'Thank you for contacting Cedar Ridge',
      html: `
        <h2>Thank you for reaching out!</h2>
        <p>Hi ${name},</p>
        <p>We've received your message and will get back to you within 24 hours.</p>
        <p>Best regards,<br>The Cedar Ridge Team</p>
      `
    },
    'program-inquiry': {
      subject: 'Your Program Inquiry - Cedar Ridge',
      html: `
        <h2>Thank you for your interest in our programs!</h2>
        <p>Hi ${name},</p>
        <p>We've received your program inquiry and will contact you within 1-2 business days with more information.</p>
        <p>Best regards,<br>The Cedar Ridge Team</p>
      `
    },
    newsletter: {
      subject: 'Welcome to Cedar Ridge Updates!',
      html: `
        <h2>Welcome to our community!</h2>
        <p>Hi ${name},</p>
        <p>Thank you for subscribing to Cedar Ridge updates. You'll receive our latest news and program announcements.</p>
        <p>Best regards,<br>The Cedar Ridge Team</p>
      `
    }
  };
  
  const template = templates[formType as keyof typeof templates];
  if (!template) return;
  
  // Using Resend for email delivery
  if (process.env.RESEND_API_KEY) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Cedar Ridge <noreply@cedarridge.com>',
        to: [email],
        subject: template.subject,
        html: template.html
      })
    });
  }
}

/**
 * Get success message based on form type
 */
function getSuccessMessage(formType: string): string {
  switch (formType) {
    case 'contact':
      return 'Thank you for your message! We\'ll get back to you within 24 hours.';
    case 'program-inquiry':
      return 'Thank you for your interest! We\'ll contact you within 1-2 business days with program details.';
    case 'newsletter':
      return 'Welcome to our community! You\'ve been successfully subscribed to our newsletter.';
    default:
      return 'Thank you for your submission!';
  }
}

/**
 * Backup submission method for when primary service fails
 */
export async function submitFormBackup(
  formType: string,
  data: any
): Promise<FormResult> {
  try {
    // Send direct email as backup
    if (process.env.BACKUP_EMAIL && process.env.RESEND_API_KEY) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'Cedar Ridge Forms <forms@cedarridge.com>',
          to: [process.env.BACKUP_EMAIL],
          subject: `[BACKUP] ${formType} submission`,
          html: `
            <h2>Backup Form Submission</h2>
            <p><strong>Form Type:</strong> ${formType}</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
            <pre>${JSON.stringify(data, null, 2)}</pre>
          `
        })
      });
    }
    
    return {
      success: true,
      message: 'Your submission has been received. We\'ll get back to you soon!'
    };
  } catch (error) {
    console.error('Backup submission failed:', error);
    return {
      success: false,
      message: 'We\'re experiencing technical difficulties. Please email us directly at info@cedarridge.com'
    };
  }
}
