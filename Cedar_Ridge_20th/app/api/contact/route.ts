/**
 * Secure contact form submission endpoint
 * Implements comprehensive security and spam protection
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { 
  validateFormSubmission, 
  logSpamAttempt 
} from '@/lib/security/spam-protection';
import { 
  verifySignedToken, 
  getServerSecret 
} from '@/lib/security/secrets';
import { 
  applySecurityHeaders, 
  getClientIP, 
  logSecurityEvent 
} from '@/lib/security/headers';

// Contact form validation schema
const contactFormSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  phone: z.string().optional(),
  subject: z.string().min(5).max(200),
  message: z.string().min(10).max(2000),
  preferredContact: z.enum(['email', 'phone', 'either']),
  consent: z.boolean().refine(val => val === true),
  
  // Security fields
  website: z.string().max(0).optional(), // Honeypot
  turnstileToken: z.string().optional(),
  
  // Behavioral tracking
  submissionTime: z.number().optional(),
  pageLoadTime: z.number().optional(),
  mouseEvents: z.number().optional(),
  keyboardEvents: z.number().optional(),
  fieldFocusTime: z.record(z.number()).optional()
});

export async function POST(request: NextRequest) {
  const clientIP = getClientIP(request);
  const startTime = Date.now();
  
  try {
    // Verify CSRF token
    const csrfToken = request.headers.get('x-csrf-token');
    if (!csrfToken) {
      logSecurityEvent('csrf_token_missing', { path: '/api/contact' }, request);
      return createErrorResponse('Missing security token', 403);
    }

    const tokenVerification = verifySignedToken(csrfToken);
    if (!tokenVerification.valid) {
      logSecurityEvent('csrf_token_invalid', { 
        error: tokenVerification.error,
        path: '/api/contact' 
      }, request);
      return createErrorResponse('Invalid security token', 403);
    }

    // Parse and validate form data
    const rawData = await request.json();
    const validationResult = contactFormSchema.safeParse(rawData);
    
    if (!validationResult.success) {
      logSecurityEvent('form_validation_failed', {
        errors: validationResult.error.errors,
        path: '/api/contact'
      }, request);
      
      return createErrorResponse(
        'Form validation failed: ' + validationResult.error.errors[0].message,
        400
      );
    }

    const formData = validationResult.data;

    // Run comprehensive spam protection
    const spamValidation = await validateFormSubmission(
      formData,
      formData.turnstileToken,
      clientIP
    );

    // Log spam attempts
    if (spamValidation.spamScore > 20) {
      logSpamAttempt(formData, spamValidation.spamScore, [], clientIP);
    }

    // Block high-risk submissions
    if (spamValidation.shouldBlock) {
      logSecurityEvent('spam_submission_blocked', {
        spamScore: spamValidation.spamScore,
        riskLevel: spamValidation.riskLevel,
        errors: spamValidation.errors
      }, request);
      
      return createErrorResponse(
        'Submission blocked by security filters. If you believe this is an error, please email us directly.',
        429
      );
    }

    // Process legitimate submission
    const submissionResult = await processContactSubmission(formData, clientIP);
    
    if (!submissionResult.success) {
      throw new Error(submissionResult.error);
    }

    // Log successful submission
    logSecurityEvent('form_submission_success', {
      spamScore: spamValidation.spamScore,
      riskLevel: spamValidation.riskLevel,
      processingTime: Date.now() - startTime
    }, request);

    const response = NextResponse.json({
      success: true,
      message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
      submissionId: submissionResult.id,
      spamScore: spamValidation.spamScore, // For development debugging
      riskLevel: spamValidation.riskLevel
    });

    return applySecurityHeaders(response, { allowCache: false });

  } catch (error) {
    console.error('Contact form submission error:', error);
    
    logSecurityEvent('form_submission_error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime: Date.now() - startTime
    }, request);

    return createErrorResponse(
      'An error occurred processing your submission. Please try again or email us directly.',
      500
    );
  }
}

/**
 * Process legitimate contact form submission
 */
async function processContactSubmission(
  formData: z.infer<typeof contactFormSchema>,
  clientIP: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  
  try {
    // Store in database (integrate with your database)
    const submissionData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone || null,
      subject: formData.subject,
      message: formData.message,
      preferredContact: formData.preferredContact,
      clientIP,
      userAgent: 'extracted from request',
      submittedAt: new Date().toISOString(),
      status: 'new'
    };

    // TODO: Insert into database
    // const { data, error } = await supabase
    //   .from('contact_submissions')
    //   .insert(submissionData)
    //   .select()
    //   .single();

    const submissionId = 'temp-' + Date.now(); // Would be actual DB ID

    // Send email notifications
    await sendEmailNotifications(formData, submissionId);

    return { success: true, id: submissionId };

  } catch (error) {
    console.error('Failed to process contact submission:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Processing failed' 
    };
  }
}

/**
 * Send email notifications
 */
async function sendEmailNotifications(
  formData: z.infer<typeof contactFormSchema>,
  submissionId: string
): Promise<void> {
  
  const resendApiKey = getServerSecret('RESEND_API_KEY');
  if (!resendApiKey) {
    console.warn('Email notifications disabled - RESEND_API_KEY not configured');
    return;
  }

  try {
    // Send notification to Cedar Ridge team
    const adminEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'noreply@cedarridge.com',
        to: [
          process.env.CONTACT_EMAIL || 'info@cedarridge.com',
          process.env.BACKUP_EMAIL || 'admin@cedarridge.com'
        ],
        subject: `New Contact Form: ${formData.subject}`,
        html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>Submission ID:</strong> ${submissionId}</p>
          <p><strong>Name:</strong> ${formData.name}</p>
          <p><strong>Email:</strong> ${formData.email}</p>
          ${formData.phone ? `<p><strong>Phone:</strong> ${formData.phone}</p>` : ''}
          <p><strong>Preferred Contact:</strong> ${formData.preferredContact}</p>
          <p><strong>Subject:</strong> ${formData.subject}</p>
          <p><strong>Message:</strong></p>
          <blockquote style="border-left: 3px solid #2A4C28; padding-left: 16px; margin: 16px 0;">
            ${formData.message.replace(/\n/g, '<br>')}
          </blockquote>
          <hr>
          <p style="color: #666; font-size: 14px;">
            Submitted: ${new Date().toLocaleString()}<br>
            Reply within 24 hours for best customer experience.
          </p>
        `
      })
    });

    if (!adminEmailResponse.ok) {
      throw new Error(`Admin email failed: ${adminEmailResponse.status}`);
    }

    // Send confirmation to user
    const userEmailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'Cedar Ridge <noreply@cedarridge.com>',
        to: formData.email,
        subject: 'Thank you for contacting Cedar Ridge',
        html: `
          <div style="max-width: 600px; margin: 0 auto; font-family: system-ui, sans-serif;">
            <h2 style="color: #2A4C28;">Thank you for contacting Cedar Ridge!</h2>
            
            <p>Hi ${formData.name},</p>
            
            <p>We've received your message about "<strong>${formData.subject}</strong>" and will get back to you within 24 hours.</p>
            
            <div style="background: #F7F7F5; padding: 16px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #2A4C28;">Your Message:</h3>
              <p style="margin-bottom: 0;">${formData.message.replace(/\n/g, '<br>')}</p>
            </div>
            
            ${formData.preferredContact !== 'email' ? 
              `<p><strong>Preferred Contact Method:</strong> ${formData.preferredContact}</p>` : ''}
            
            <p>If you have any urgent questions, you can reach us directly at:</p>
            <ul>
              <li><strong>Phone:</strong> (555) 123-4567</li>
              <li><strong>Email:</strong> info@cedarridge.com</li>
              <li><strong>Emergency:</strong> (555) 911-HELP</li>
            </ul>
            
            <p>Thank you for your interest in Cedar Ridge!</p>
            
            <p style="color: #666; font-size: 14px; border-top: 1px solid #ddd; padding-top: 16px; margin-top: 32px;">
              Cedar Ridge Outdoor Programs<br>
              123 Cedar Ridge Road, Mountain View, State 12345<br>
              <strong>Reference ID:</strong> ${submissionId}
            </p>
          </div>
        `
      })
    });

    if (!userEmailResponse.ok) {
      console.warn(`User confirmation email failed: ${userEmailResponse.status}`);
      // Don't throw here - admin notification is more important
    }

    console.log(`✅ Email notifications sent for submission ${submissionId}`);

  } catch (error) {
    console.error('Failed to send email notifications:', error);
    // Don't throw - form submission should still succeed even if emails fail
  }
}

/**
 * Create standardized error responses
 */
function createErrorResponse(message: string, status: number): NextResponse {
  const response = NextResponse.json({
    error: message,
    timestamp: new Date().toISOString()
  }, { status });

  return applySecurityHeaders(response, { allowCache: false });
}
