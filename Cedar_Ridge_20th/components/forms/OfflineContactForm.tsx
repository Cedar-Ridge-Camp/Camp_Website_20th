/**
 * Offline-capable contact form for Cedar Ridge
 * Automatically queues submissions when offline
 */

'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useOfflineManager } from '@/lib/pwa/offline-manager';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Primitives';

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

export function OfflineContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | 'queued' | null;
    message: string;
  }>({ type: null, message: '' });

  const { isOnline, queueForm, queueStatus } = useOfflineManager();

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

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });

    try {
      // If offline, queue the form
      if (!isOnline) {
        await queueForm(data);
        setSubmitStatus({
          type: 'queued',
          message: 'You\'re offline. Your message has been saved and will be sent when you reconnect to the internet.'
        });
        reset();
        return;
      }

      // Try to submit online
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitStatus({
          type: 'success',
          message: result.message || 'Thank you for your message! We\'ll get back to you within 24 hours.'
        });
        reset();
      } else {
        // If online but server error, still queue the form
        if (response.status >= 500) {
          await queueForm(data);
          setSubmitStatus({
            type: 'queued',
            message: 'Server temporarily unavailable. Your message has been saved and will be sent automatically.'
          });
          reset();
        } else {
          setSubmitStatus({
            type: 'error',
            message: result.error || 'An error occurred. Please try again.'
          });
        }
      }
    } catch (error) {
      console.error('Form submission error:', error);
      
      // Network error - queue the form
      await queueForm(data);
      setSubmitStatus({
        type: 'queued',
        message: 'Network error. Your message has been saved and will be sent when connection is restored.'
      });
      reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg border border-cr-forest-6 shadow-sm">
      {/* Header with connection status */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-cr-forest">Contact Cedar Ridge</h2>
          <ConnectionIndicator isOnline={isOnline} />
        </div>
        
        {/* Queue status */}
        {queueStatus.count > 0 && (
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              💾 You have {queueStatus.count} message{queueStatus.count > 1 ? 's' : ''} waiting to be sent when you reconnect.
            </p>
          </div>
        )}
      </div>

      {/* Submit status */}
      {submitStatus.type && (
        <div className={`mb-6 p-4 rounded-lg border ${getStatusStyles(submitStatus.type)}`}>
          <div className="flex items-center">
            <span className="mr-2">
              {submitStatus.type === 'success' && '✅'}
              {submitStatus.type === 'error' && '❌'}
              {submitStatus.type === 'queued' && '💾'}
            </span>
            <p className="text-sm">{submitStatus.message}</p>
          </div>
        </div>
      )}

      {/* Offline notice */}
      {!isOnline && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center">
            <span className="mr-2">📡</span>
            <div>
              <p className="text-sm font-medium text-yellow-800">Offline Mode</p>
              <p className="text-xs text-yellow-700 mt-1">
                You can still send messages - they'll be delivered when you reconnect.
              </p>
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

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full"
          size="lg"
        >
          {isSubmitting ? (
            isOnline ? 'Sending Message...' : 'Saving Message...'
          ) : (
            isOnline ? 'Send Message' : 'Save Message for Later'
          )}
        </Button>

        {/* Offline info */}
        <div className="text-xs text-gray-600 text-center space-y-1">
          <p>🔒 This form works offline and your data is kept secure.</p>
          {!isOnline && (
            <p>📱 Your message will be automatically sent when you reconnect.</p>
          )}
        </div>
      </form>
    </div>
  );
}

/**
 * Connection status indicator
 */
function ConnectionIndicator({ isOnline }: { isOnline: boolean }) {
  return (
    <div className={`flex items-center text-xs font-medium px-2 py-1 rounded-full ${
      isOnline 
        ? 'bg-green-100 text-green-800' 
        : 'bg-yellow-100 text-yellow-800'
    }`}>
      <div className={`w-2 h-2 rounded-full mr-1 ${
        isOnline ? 'bg-green-500' : 'bg-yellow-500'
      }`} />
      {isOnline ? 'Online' : 'Offline'}
    </div>
  );
}

/**
 * Get styles for status messages
 */
function getStatusStyles(type: 'success' | 'error' | 'queued') {
  switch (type) {
    case 'success':
      return 'bg-green-50 border-green-200 text-green-800';
    case 'error':
      return 'bg-red-50 border-red-200 text-red-800';
    case 'queued':
      return 'bg-blue-50 border-blue-200 text-blue-800';
    default:
      return '';
  }
}
