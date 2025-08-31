/**
 * Netlify Function for enhanced contact form processing
 * Includes spam filtering, validation, and email notifications
 */
import { Handler } from '@netlify/functions';
import { z } from 'zod';

// Contact form validation schema
const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
  'form-name': z.literal('contact'),
  // Honeypot field for spam detection
  'bot-field': z.string().max(0, 'Spam detection triggered').optional(),
});

// Spam detection patterns
const SPAM_PATTERNS = [
  /\b(viagra|cialis|casino|poker|lottery|winner)\b/i,
  /\b(make money|work from home|guaranteed income)\b/i,
  /\b(click here|limited time|act now|urgent)\b/i,
  /(http:\/\/|https:\/\/)[^\s]{20,}/g
];

// Rate limiting (simple in-memory store for demo)
const submissions = new Map<string, number[]>();

function calculateSpamScore(data: any): number {
  let score = 0;
  const text = `${data.name} ${data.email} ${data.subject} ${data.message}`.toLowerCase();
  
  // Check spam patterns
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(text)) {
      score += 20;
    }
  }
  
  // Check for repeated characters
  if (/(.)\1{4,}/.test(text)) score += 10;
  
  // Check for all caps
  if (/[A-Z]{10,}/.test(data.message || '')) score += 5;
  
  // Check honeypot
  if (data['bot-field']?.trim()) score += 50;
  
  return score;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  
  if (!submissions.has(ip)) {
    submissions.set(ip, []);
  }
  
  const userSubmissions = submissions.get(ip)!;
  
  // Remove submissions older than 1 hour
  const recentSubmissions = userSubmissions.filter(time => now - time < hour);
  
  // Allow max 5 submissions per hour
  if (recentSubmissions.length >= 5) {
    return false;
  }
  
  // Add current submission
  recentSubmissions.push(now);
  submissions.set(ip, recentSubmissions);
  
  return true;
}

export const handler: Handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: {
        'Allow': 'POST',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  // Add CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  try {
    // Parse form data
    const formData = event.body ? JSON.parse(event.body) : {};
    
    // Validate input
    const validationResult = contactFormSchema.safeParse(formData);
    
    if (!validationResult.success) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Validation failed',
          details: validationResult.error.errors
        }),
      };
    }

    const data = validationResult.data;
    
    // Get client IP for rate limiting
    const clientIP = event.headers['x-forwarded-for'] || 
                    event.headers['x-real-ip'] || 
                    'unknown';

    // Check rate limiting
    if (!checkRateLimit(clientIP)) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({
          error: 'Too many requests. Please wait before submitting again.'
        }),
      };
    }

    // Spam detection
    const spamScore = calculateSpamScore(data);
    
    if (spamScore > 30) {
      console.log(`High spam score (${spamScore}) from IP: ${clientIP}`, data);
      
      if (spamScore > 50) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({
            error: 'Submission rejected by spam filter.'
          }),
        };
      }
    }

    // Send email notification (if configured)
    if (process.env.RESEND_API_KEY) {
      await sendEmailNotification(data, spamScore);
    }

    // Log submission for manual review if needed
    console.log('Contact form submission:', {
      name: data.name,
      email: data.email,
      subject: data.subject,
      spamScore,
      ip: clientIP,
      timestamp: new Date().toISOString()
    });

    // Send success response
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
      }),
    };

  } catch (error) {
    console.error('Contact form error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'An error occurred while processing your submission. Please try again.',
      }),
    };
  }
};

async function sendEmailNotification(data: any, spamScore: number) {
  if (!process.env.RESEND_API_KEY) {
    console.log('No Resend API key configured, skipping email notification');
    return;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Cedar Ridge <noreply@cedarridge.com>',
        to: [process.env.CONTACT_EMAIL || 'info@cedarridge.com'],
        subject: `Contact Form: ${data.subject}`,
        html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>From:</strong> ${data.name} (${data.email})</p>
          ${data.phone ? `<p><strong>Phone:</strong> ${data.phone}</p>` : ''}
          <p><strong>Subject:</strong> ${data.subject}</p>
          <p><strong>Message:</strong></p>
          <p style="white-space: pre-wrap;">${data.message}</p>
          
          <hr>
          <p><small>Spam Score: ${spamScore}/100</small></p>
          <p><small>Submitted: ${new Date().toLocaleString()}</small></p>
        `,
      }),
    });

    if (!response.ok) {
      throw new Error(`Email API error: ${response.status}`);
    }

    // Send confirmation email to user
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Cedar Ridge <noreply@cedarridge.com>',
        to: [data.email],
        subject: 'Thank you for contacting Cedar Ridge',
        html: `
          <h2>Thank you for reaching out!</h2>
          <p>Hi ${data.name},</p>
          <p>We've received your message about "${data.subject}" and will get back to you within 24 hours.</p>
          <p>Best regards,<br>The Cedar Ridge Team</p>
          
          <hr>
          <p><small>This is an automated confirmation. Please do not reply to this email.</small></p>
        `,
      }),
    });

    console.log('Email notifications sent successfully');
  } catch (error) {
    console.error('Failed to send email notification:', error);
    // Don't fail the entire request if email fails
  }
}
