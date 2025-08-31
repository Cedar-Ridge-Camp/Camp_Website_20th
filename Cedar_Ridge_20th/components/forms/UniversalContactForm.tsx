/**
 * Universal contact form for Cedar Ridge
 * Automatically routes to the best available form service
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Primitives';
import { formService, FormSubmissionData } from '@/lib/forms/static-forms';
import { useOfflineManager } from '@/lib/pwa/offline-manager';

// Form validation schema
const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address').max(255),
  phone: z.string().optional(),
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
  preferredContact: z.enum(['email', 'phone', 'either']).default('email')
});

type ContactFormData = z.infer<typeof contactFormSchema>;

interface FormSubmissionResponse {
  success: boolean;
  message: string;
  provider?: string;
  error?: string;
}

export function UniversalContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | 'info' | null;
    message: string;
    provider?: string;
  }>({ type: null, message: '' });
  
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [availableProviders, setAvailableProviders] = useState<string[]>([]);
  const { isOnline, queueForm } = useOfflineManager();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      preferredContact: 'email'
    }
  });

  useEffect(() => {
    // Get available form providers
    setAvailableProviders(formService.getAvailableProviders());
    
    // Load Turnstile if available
    loadTurnstile();
  }, []);

  const loadTurnstile = () => {
    if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return;
    
    if (!window.turnstile && !document.querySelector('script[src*="turnstile"]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      script.onload = renderTurnstile;
      document.head.appendChild(script);
    } else if (window.turnstile) {
      renderTurnstile();
    }
  };

  const renderTurnstile = () => {
    if (window.turnstile && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      const container = document.getElementById('turnstile-container');
      if (container) {
        window.turnstile.render(container, {
          sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
          callback: (token: string) => setTurnstileToken(token),
          'error-callback': () => setTurnstileToken(''),
          theme: 'light',
          size: 'normal'
        });
      }
    }
  };

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });

    try {
      // Prepare submission data
      const submissionData: FormSubmissionData = {
        ...data,
        turnstileToken: turnstileToken || undefined
      };

      let result: FormSubmissionResponse;

      // Try primary form service first
      if (isOnline && availableProviders.length > 0) {
        result = await submitToPrimary(submissionData);
      } else {
        // Fallback to offline queue or direct email
        result = await submitFallback(submissionData);
      }

      if (result.success) {
        setSubmitStatus({
          type: 'success',
          message: result.message,
          provider: result.provider
        });
        reset();
        
        // Reset Turnstile
        if (window.turnstile) {
          window.turnstile.reset();
          setTurnstileToken('');
        }
      } else {
        setSubmitStatus({
          type: 'error',
          message: result.message,
          provider: result.provider
        });
      }

    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus({
        type: 'error',
        message: 'An unexpected error occurred. Please try again or contact us directly.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitToPrimary = async (data: FormSubmissionData): Promise<FormSubmissionResponse> => {
    // Try Cloudflare Pages Function first
    try {
      const response = await fetch('/api/forms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...data,
          token: data.turnstileToken
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        return {
          success: true,
          message: result.message,
          provider: 'Cloudflare Pages'
        };
      } else {
        throw new Error(result.error || 'Cloudflare submission failed');
      }
    } catch (error) {
      console.warn('Cloudflare Pages submission failed, trying static forms...', error);
      
      // Fallback to static form services
      return await formService.submit(data);
    }
  };

  const submitFallback = async (data: FormSubmissionData): Promise<FormSubmissionResponse> => {
    if (!isOnline) {
      // Queue for offline submission
      await queueForm(data);
      return {
        success: true,
        message: 'You\'re offline. Your message has been saved and will be sent when you reconnect.',
        provider: 'Offline Queue'
      };
    }

    // Try static form services
    const result = await formService.submit(data);
    
    if (!result.success) {
      // Final fallback - queue the form
      await queueForm(data);
      return {
        success: true,
        message: 'Form services are temporarily unavailable. Your message has been queued and will be sent when possible.',
        provider: 'Offline Queue'
      };
    }

    return result;
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg border border-cr-forest-6 shadow-sm">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-cr-forest mb-2">Contact Cedar Ridge</h2>
        
        {/* Service status indicator */}
        <div className="flex items-center text-sm text-gray-600">
          <div className={`w-2 h-2 rounded-full mr-2 ${
            isOnline ? 'bg-green-500' : 'bg-yellow-500'
          }`} />
          {isOnline ? (
            <span>
              Online - Using {availableProviders[0] || 'Cloudflare Pages'}
              {availableProviders.length > 1 && ` (${availableProviders.length - 1} backup${availableProviders.length > 2 ? 's' : ''})`}
            </span>
          ) : (
            <span>Offline - Messages will be queued</span>
          )}
        </div>
      </div>

      {/* Submit status */}
      {submitStatus.type && (
        <div className={`mb-6 p-4 rounded-lg border ${getStatusStyles(submitStatus.type)}`}>
          <div className="flex items-center">
            <span className="mr-2">
              {submitStatus.type === 'success' && '✅'}
              {submitStatus.type === 'error' && '❌'}
              {submitStatus.type === 'info' && 'ℹ️'}
            </span>
            <div>
              <p className="text-sm font-medium">{submitStatus.message}</p>
              {submitStatus.provider && (
                <p className="text-xs mt-1 opacity-75">
                  Sent via {submitStatus.provider}
                </p>
              )}
            </div>
          </div>
        </div>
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

        {/* Phone Field */}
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

        {/* Turnstile Captcha */}
        {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
          <div className="flex justify-center">
            <div id="turnstile-container" />
          </div>
        )}

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full"
          size="lg"
        >
          {isSubmitting ? 'Sending Message...' : 'Send Message'}
        </Button>

        {/* Form info */}
        <div className="text-xs text-gray-600 text-center space-y-1">
          <p>🔒 This form uses multiple delivery methods for reliability.</p>
          <p>📧 We'll respond within 24 hours during business days.</p>
          {!isOnline && (
            <p className="text-yellow-700">📱 Offline mode - messages will be sent when reconnected.</p>
          )}
        </div>
      </form>
    </div>
  );
}

/**
 * Get styles for status messages
 */
function getStatusStyles(type: 'success' | 'error' | 'info') {
  switch (type) {
    case 'success':
      return 'bg-green-50 border-green-200 text-green-800';
    case 'error':
      return 'bg-red-50 border-red-200 text-red-800';
    case 'info':
      return 'bg-blue-50 border-blue-200 text-blue-800';
    default:
      return '';
  }
}

// Global Turnstile interface
declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: {
        sitekey: string;
        callback?: (token: string) => void;
        'error-callback'?: () => void;
        theme?: 'light' | 'dark';
        size?: 'normal' | 'compact';
      }) => string;
      reset: (widgetId?: string) => void;
    };
  }
}
