/**
 * Cloudflare Pages Function for Cedar Ridge contact forms
 * Handles form submissions with spam protection, D1 storage, and email notifications
 */

interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET: string;
  CONTACT_EMAIL: string;
  BACKUP_EMAIL: string;
}

interface FormData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  preferredContact?: 'email' | 'phone' | 'either';
  token: string; // Turnstile token
  timestamp?: string;
  source?: string;
}

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

/**
 * Main form handler - processes POST requests
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // Set CORS headers for all responses
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  try {
    // Parse form data
    const data: FormData = await request.json();
    
    // Validate required fields
    const validation = validateFormData(data);
    if (!validation.valid) {
      return new Response(JSON.stringify({
        success: false,
        error: validation.error
      }), {
        status: 400,
        headers: corsHeaders
      });
    }

    // Verify Turnstile token
    const turnstileValid = await verifyTurnstile(data.token, env.TURNSTILE_SECRET);
    if (!turnstileValid.success) {
      console.error('Turnstile verification failed:', turnstileValid.errors);
      return new Response(JSON.stringify({
        success: false,
        error: 'Spam protection failed. Please try again.'
      }), {
        status: 400,
        headers: corsHeaders
      });
    }

    // Generate submission ID
    const submissionId = generateSubmissionId();

    // Store in D1 database
    const dbResult = await storeSubmission(env.DB, data, submissionId);
    if (!dbResult.success) {
      console.error('Database storage failed:', dbResult.error);
      // Continue with email even if DB fails
    }

    // Send email notifications
    const emailResult = await sendEmailNotifications(env, data, submissionId);
    if (!emailResult.success) {
      console.error('Email sending failed:', emailResult.error);
      // Log but don't fail the request - form is still stored
    }

    // Success response
    return new Response(JSON.stringify({
      success: true,
      message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
      submissionId: submissionId
    }), {
      status: 200,
      headers: corsHeaders
    });

  } catch (error) {
    console.error('Form submission error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: 'An unexpected error occurred. Please try again or contact us directly.'
    }), {
      status: 500,
      headers: corsHeaders
    });
  }
};

/**
 * Handle OPTIONS requests for CORS
 */
export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
};

/**
 * Validate form data
 */
function validateFormData(data: FormData): { valid: boolean; error?: string } {
  if (!data.name || data.name.trim().length < 2) {
    return { valid: false, error: 'Name must be at least 2 characters' };
  }
  
  if (!data.email || !isValidEmail(data.email)) {
    return { valid: false, error: 'Please provide a valid email address' };
  }
  
  if (!data.subject || data.subject.trim().length < 5) {
    return { valid: false, error: 'Subject must be at least 5 characters' };
  }
  
  if (!data.message || data.message.trim().length < 10) {
    return { valid: false, error: 'Message must be at least 10 characters' };
  }
  
  if (!data.token) {
    return { valid: false, error: 'Spam protection token missing' };
  }

  // Check for suspicious content
  const suspiciousPatterns = [
    /\b(viagra|cialis|casino|poker|lottery)\b/i,
    /\b(make money|work from home|guaranteed income)\b/i,
    /\b(click here|limited time|act now)\b/i
  ];

  const fullText = `${data.name} ${data.email} ${data.subject} ${data.message}`.toLowerCase();
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(fullText)) {
      return { valid: false, error: 'Message contains prohibited content' };
    }
  }
  
  return { valid: true };
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
}

/**
 * Verify Turnstile token
 */
async function verifyTurnstile(token: string, secret: string): Promise<{ success: boolean; errors?: string[] }> {
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: secret,
        response: token
      })
    });

    const result: TurnstileResponse = await response.json();
    
    return {
      success: result.success,
      errors: result['error-codes']
    };
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return { success: false, errors: ['verification-failed'] };
  }
}

/**
 * Store form submission in D1 database
 */
async function storeSubmission(
  db: D1Database, 
  data: FormData, 
  submissionId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const stmt = db.prepare(`
      INSERT INTO forms (
        id, name, email, phone, subject, message, 
        preferred_contact, created_at, source, status
      ) VALUES (
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'), ?8, 'new'
      )
    `);

    await stmt.bind(
      submissionId,
      data.name.trim(),
      data.email.trim().toLowerCase(),
      data.phone?.trim() || null,
      data.subject.trim(),
      data.message.trim(),
      data.preferredContact || 'email',
      data.source || 'website'
    ).run();

    return { success: true };
  } catch (error) {
    console.error('D1 storage error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Database storage failed' 
    };
  }
}

/**
 * Send email notifications
 */
async function sendEmailNotifications(
  env: Env, 
  data: FormData, 
  submissionId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const primaryEmail = env.CONTACT_EMAIL || 'info@cedarridge.com';
    const backupEmail = env.BACKUP_EMAIL;
    
    // Prepare email recipients
    const recipients = [primaryEmail];
    if (backupEmail && backupEmail !== primaryEmail) {
      recipients.push(backupEmail);
    }

    // Send notification to Cedar Ridge team
    const adminEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Cedar Ridge Forms <noreply@cedarridge.com>',
        to: recipients,
        subject: `New Contact Form: ${data.subject}`,
        html: generateAdminEmailHTML(data, submissionId),
        reply_to: data.email
      })
    });

    if (!adminEmailResponse.ok) {
      const errorText = await adminEmailResponse.text();
      throw new Error(`Admin email failed (${adminEmailResponse.status}): ${errorText}`);
    }

    // Send confirmation to user
    const userEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Cedar Ridge <noreply@cedarridge.com>',
        to: data.email,
        subject: 'Thank you for contacting Cedar Ridge',
        html: generateUserEmailHTML(data, submissionId)
      })
    });

    if (!userEmailResponse.ok) {
      console.warn('User confirmation email failed:', await userEmailResponse.text());
      // Don't fail the whole request for user email issues
    }

    return { success: true };
  } catch (error) {
    console.error('Email sending error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Email sending failed' 
    };
  }
}

/**
 * Generate admin notification email HTML
 */
function generateAdminEmailHTML(data: FormData, submissionId: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Contact Form Submission</title>
      <style>
        body { font-family: system-ui, sans-serif; line-height: 1.6; color: #333; }
        .header { background: #2A4C28; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .field { margin-bottom: 15px; }
        .field strong { display: inline-block; min-width: 120px; color: #2A4C28; }
        .message { background: #F7F7F5; padding: 15px; border-radius: 5px; margin-top: 10px; }
        .footer { background: #F3F4F6; padding: 15px; font-size: 14px; color: #6B7280; }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>🏕️ New Contact Form Submission</h2>
        <p>Cedar Ridge 20th Anniversary Website</p>
      </div>
      
      <div class="content">
        <div class="field">
          <strong>Submission ID:</strong> ${submissionId}
        </div>
        <div class="field">
          <strong>Name:</strong> ${escapeHtml(data.name)}
        </div>
        <div class="field">
          <strong>Email:</strong> 
          <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a>
        </div>
        ${data.phone ? `
        <div class="field">
          <strong>Phone:</strong> 
          <a href="tel:${escapeHtml(data.phone)}">${escapeHtml(data.phone)}</a>
        </div>
        ` : ''}
        <div class="field">
          <strong>Preferred Contact:</strong> ${escapeHtml(data.preferredContact || 'email')}
        </div>
        <div class="field">
          <strong>Subject:</strong> ${escapeHtml(data.subject)}
        </div>
        <div class="field">
          <strong>Message:</strong>
          <div class="message">${escapeHtml(data.message).replace(/\n/g, '<br>')}</div>
        </div>
      </div>
      
      <div class="footer">
        <p>Submitted: ${new Date().toLocaleString()}</p>
        <p>Please respond within 24 hours for best customer experience.</p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Generate user confirmation email HTML
 */
function generateUserEmailHTML(data: FormData, submissionId: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Thank you for contacting Cedar Ridge</title>
      <style>
        body { font-family: system-ui, sans-serif; line-height: 1.6; color: #333; }
        .header { background: #2A4C28; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        .message-box { background: #F7F7F5; padding: 15px; border-radius: 5px; border-left: 4px solid #B86F50; }
        .contact-info { background: #F0F9FF; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { background: #F3F4F6; padding: 15px; font-size: 14px; color: #6B7280; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>🏕️ Thank you for contacting Cedar Ridge!</h2>
        <p>20 Years of Outdoor Education Excellence</p>
      </div>
      
      <div class="content">
        <p>Hi ${escapeHtml(data.name)},</p>
        
        <p>We've received your message about "<strong>${escapeHtml(data.subject)}</strong>" and will get back to you within 24 hours.</p>
        
        <div class="message-box">
          <h4 style="margin-top: 0; color: #2A4C28;">Your Message:</h4>
          <p style="margin-bottom: 0;">${escapeHtml(data.message).replace(/\n/g, '<br>')}</p>
        </div>
        
        ${data.preferredContact !== 'email' ? `
        <p><strong>Preferred Contact Method:</strong> ${escapeHtml(data.preferredContact || 'email')}</p>
        ` : ''}
        
        <div class="contact-info">
          <h4 style="margin-top: 0; color: #2A4C28;">If you need immediate assistance:</h4>
          <ul style="margin-bottom: 0;">
            <li><strong>Phone:</strong> <a href="tel:555-123-4567">(555) 123-4567</a></li>
            <li><strong>Email:</strong> <a href="mailto:info@cedarridge.com">info@cedarridge.com</a></li>
            <li><strong>Emergency:</strong> <a href="tel:555-911-4357">(555) 911-HELP</a></li>
          </ul>
        </div>
        
        <p>Thank you for your interest in Cedar Ridge's 20th Anniversary programs!</p>
        
        <p>Best regards,<br>
        The Cedar Ridge Team</p>
      </div>
      
      <div class="footer">
        <p>Cedar Ridge Outdoor Programs<br>
        123 Cedar Ridge Road, Mountain View, State 12345<br>
        <strong>Reference ID:</strong> ${submissionId}</p>
        
        <p style="margin-top: 15px;">
          <a href="https://cedarridge.com">Visit our website</a> | 
          <a href="https://cedarridge.com/20th-anniversary">20th Anniversary</a>
        </p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Generate unique submission ID
 */
function generateSubmissionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `cr_${timestamp}_${random}`;
}
