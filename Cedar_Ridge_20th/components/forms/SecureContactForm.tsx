/**
 * Secure contact form with comprehensive spam protection
 * Includes CSRF tokens, honeypot, Turnstile, and behavioral tracking
 */
'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Primitives';
import { Alert, AlertDescription } from '@/components/ui/Primitives';
import { HONEYPOT_CONFIG, BehaviorTracker } from '@/lib/security/spam-protection';

// Form validation schema
const contactFormSchema = z.object({
  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  email: z.string()
    .email('Please enter a valid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  phone: z.string()
    .regex(/^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/, 'Please enter a valid phone number')
    .optional()
    .or(z.literal('')),
  
  subject: z.string()
    .min(5, 'Subject must be at least 5 characters')
    .max(200, 'Subject must be less than 200 characters'),
  
  message: z.string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message must be less than 2000 characters'),
  
  preferredContact: z.enum(['email', 'phone', 'either']).default('email'),
  
  // Hidden honeypot field
  website: z.string().max(0, 'Spam detection triggered').optional(),
  
  // Consent checkbox
  consent: z.boolean().refine(val => val === true, 'You must agree to our privacy policy')
});

type ContactFormData = z.infer<typeof contactFormSchema>;

interface TurnstileWidget {
  render: (container: string | HTMLElement, options: {
    sitekey: string;
    callback?: (token: string) => void;
    'error-callback'?: () => void;
    theme?: 'light' | 'dark';
    size?: 'normal' | 'compact';
  }) => string;
  reset: (widgetId?: string) => void;
  getResponse: (widgetId?: string) => string;
}

declare global {
  interface Window {
    turnstile?: TurnstileWidget;
    onTurnstileLoad?: () => void;
  }
}

export function SecureContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | 'warning' | null;
    message: string;
  }>({ type: null, message: '' });
  
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string>('');
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      preferredContact: 'email',
      website: '', // Honeypot field
      consent: false
    }
  });

  // Initialize behavior tracking and load CSRF token
  useEffect(() => {
    BehaviorTracker.init();
    loadCSRFToken();
    loadTurnstile();
  }, []);

  const loadCSRFToken = async () => {
    try {
      const response = await fetch('/api/csrf-token');
      const data = await response.json();
      setCsrfToken(data.token);
    } catch (error) {
      console.error('Failed to load CSRF token:', error);
    }
  };

  const loadTurnstile = () => {
    // Load Turnstile script if not already loaded
    if (!window.turnstile && !document.querySelector('script[src*="turnstile"]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        renderTurnstile();
      };
      
      document.head.appendChild(script);
    } else if (window.turnstile) {
      renderTurnstile();
    }
  };

  const renderTurnstile = () => {
    if (window.turnstile && turnstileRef.current && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
        callback: (token: string) => {
          setTurnstileToken(token);
        },
        'error-callback': () => {
          setTurnstileToken('');
          setSubmitStatus({
            type: 'error',
            message: 'Captcha verification failed. Please try again.'
          });
        },
        theme: 'light',
        size: 'normal'
      });
    }
  };

  const onSubmit = async (data: ContactFormData) => {
    if (!csrfToken) {
      setSubmitStatus({
        type: 'error',
        message: 'Security token missing. Please refresh the page and try again.'
      });
      return;
    }

    if (!turnstileToken && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      setSubmitStatus({
        type: 'error',
        message: 'Please complete the captcha verification.'
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });

    try {
      // Add behavioral metrics and security data
      const behaviorMetrics = BehaviorTracker.getMetrics();
      
      const submissionData = {
        ...data,
        ...behaviorMetrics,
        turnstileToken,
        timestamp: new Date().toISOString()
      };

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify(submissionData)
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitStatus({
          type: 'success',
          message: result.message || 'Thank you for your message! We\'ll get back to you within 24 hours.'
        });
        
        // Reset form on success
        reset();
        setTurnstileToken('');
        
        // Reset Turnstile widget
        if (window.turnstile && turnstileWidgetId.current) {
          window.turnstile.reset(turnstileWidgetId.current);
        }
        
        // Load new CSRF token
        loadCSRFToken();
        
      } else {
        setSubmitStatus({
          type: 'error',
          message: result.error || 'An error occurred. Please try again.'
        });
        
        // Reset Turnstile on error
        if (window.turnstile && turnstileWidgetId.current) {
          window.turnstile.reset(turnstileWidgetId.current);
        }
      }
    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus({
        type: 'error',
        message: 'Network error. Please check your connection and try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg border border-cr-forest-6 shadow-sm">
      <h2 className="text-2xl font-bold text-cr-forest mb-6">Contact Cedar Ridge</h2>
      
      {submitStatus.type && (
        <Alert 
          variant={submitStatus.type === 'success' ? 'default' : 'destructive'}
          className="mb-6"
        >
          <AlertDescription>
            {submitStatus.message}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Name Field */}
        <div>
          <Label htmlFor="name" className="required">
            Your Name
          </Label>
          <Input
            id="name"
            type="text"
            {...register('name')}
            className={errors.name ? 'border-red-500' : ''}
            placeholder="John Doe"
            autoComplete="name"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Email Field */}
        <div>
          <Label htmlFor="email" className="required">
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            {...register('email')}
            className={errors.email ? 'border-red-500' : ''}
            placeholder="john@example.com"
            autoComplete="email"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>

        {/* Phone Field (Optional) */}
        <div>
          <Label htmlFor="phone">
            Phone Number (Optional)
          </Label>
          <Input
            id="phone"
            type="tel"
            {...register('phone')}
            className={errors.phone ? 'border-red-500' : ''}
            placeholder="(555) 123-4567"
            autoComplete="tel"
          />
          {errors.phone && (
            <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
          )}
        </div>

        {/* Subject Field */}
        <div>
          <Label htmlFor="subject" className="required">
            Subject
          </Label>
          <Input
            id="subject"
            type="text"
            {...register('subject')}
            className={errors.subject ? 'border-red-500' : ''}
            placeholder="Summer program inquiry"
          />
          {errors.subject && (
            <p className="mt-1 text-sm text-red-600">{errors.subject.message}</p>
          )}
        </div>

        {/* Message Field */}
        <div>
          <Label htmlFor="message" className="required">
            Message
          </Label>
          <Textarea
            id="message"
            rows={5}
            {...register('message')}
            className={errors.message ? 'border-red-500' : ''}
            placeholder="Tell us about your interest in Cedar Ridge programs..."
          />
          {errors.message && (
            <p className="mt-1 text-sm text-red-600">{errors.message.message}</p>
          )}
        </div>

        {/* Preferred Contact Method */}
        <div>
          <Label>Preferred Contact Method</Label>
          <div className="mt-2 space-y-2">
            <label className="flex items-center">
              <input
                type="radio"
                value="email"
                {...register('preferredContact')}
                className="mr-2"
              />
              Email
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="phone"
                {...register('preferredContact')}
                className="mr-2"
              />
              Phone
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="either"
                {...register('preferredContact')}
                className="mr-2"
              />
              Either method is fine
            </label>
          </div>
        </div>

        {/* Honeypot Field - Hidden from users */}
        <div style={HONEYPOT_CONFIG.styles}>
          <Label htmlFor="website">
            Website (Leave this field blank)
          </Label>
          <Input
            id="website"
            type="text"
            {...register('website')}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* Turnstile Captcha */}
        {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
          <div className="flex justify-center">
            <div ref={turnstileRef} />
          </div>
        )}

        {/* Privacy Consent */}
        <div className="flex items-start space-x-2">
          <input
            type="checkbox"
            id="consent"
            {...register('consent')}
            className="mt-1"
          />
          <Label htmlFor="consent" className="text-sm leading-5">
            I agree to the{' '}
            <a 
              href="/privacy" 
              className="text-cr-copper hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Privacy Policy
            </a>{' '}
            and consent to the collection and use of my information as described.
          </Label>
        </div>
        {errors.consent && (
          <p className="text-sm text-red-600">{errors.consent.message}</p>
        )}

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isSubmitting || !csrfToken || (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
          className="w-full"
          size="lg"
        >
          {isSubmitting ? 'Sending Message...' : 'Send Message'}
        </Button>

        {/* Security Notice */}
        <div className="text-xs text-gray-600 text-center">
          <p>🔒 This form is protected by advanced spam filtering and security measures.</p>
          <p>Your information is encrypted and handled according to our privacy policy.</p>
        </div>
      </form>
    </div>
  );
}
