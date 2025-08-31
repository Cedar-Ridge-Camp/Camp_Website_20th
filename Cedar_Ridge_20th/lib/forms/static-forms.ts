/**
 * Static form service implementations for Cedar Ridge
 * Provides backup form solutions using third-party services
 */

'use client';

export interface FormSubmissionData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  preferredContact?: 'email' | 'phone' | 'either';
  turnstileToken?: string;
}

export interface FormResponse {
  success: boolean;
  message: string;
  error?: string;
  provider?: string;
}

/**
 * Web3Forms integration (free tier: 250 submissions/month)
 */
export class Web3FormsService {
  private accessKey: string;
  
  constructor(accessKey: string) {
    this.accessKey = accessKey;
  }

  async submit(data: FormSubmissionData): Promise<FormResponse> {
    try {
      const formData = new FormData();
      
      // Required Web3Forms fields
      formData.append('access_key', this.accessKey);
      formData.append('subject', `Cedar Ridge Contact: ${data.subject}`);
      formData.append('from_name', 'Cedar Ridge Website');
      formData.append('redirect', 'https://cedarridge.com/thank-you');
      
      // Form data
      formData.append('name', data.name);
      formData.append('email', data.email);
      if (data.phone) formData.append('phone', data.phone);
      formData.append('inquiry_subject', data.subject);
      formData.append('message', data.message);
      if (data.preferredContact) {
        formData.append('preferred_contact', data.preferredContact);
      }
      
      // Add Turnstile token if available
      if (data.turnstileToken) {
        formData.append('h-captcha-response', data.turnstileToken);
      }
      
      // Add metadata
      formData.append('source', 'Cedar Ridge 20th Anniversary Website');
      formData.append('submission_time', new Date().toISOString());

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        return {
          success: true,
          message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
          provider: 'Web3Forms'
        };
      } else {
        return {
          success: false,
          message: 'Failed to send message. Please try again.',
          error: result.message || 'Unknown error',
          provider: 'Web3Forms'
        };
      }

    } catch (error) {
      console.error('Web3Forms submission error:', error);
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
        error: error instanceof Error ? error.message : 'Network error',
        provider: 'Web3Forms'
      };
    }
  }
}

/**
 * Formspree integration (free tier: 50 submissions/month)
 */
export class FormspreeService {
  private formId: string;
  
  constructor(formId: string) {
    this.formId = formId;
  }

  async submit(data: FormSubmissionData): Promise<FormResponse> {
    try {
      const response = await fetch(`https://formspree.io/f/${this.formId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          subject: data.subject,
          message: data.message,
          preferred_contact: data.preferredContact || 'email',
          source: 'Cedar Ridge 20th Anniversary Website',
          submission_time: new Date().toISOString(),
          // Turnstile token (Formspree will validate if configured)
          'g-recaptcha-response': data.turnstileToken || ''
        })
      });

      if (response.ok) {
        return {
          success: true,
          message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
          provider: 'Formspree'
        };
      } else {
        const result = await response.json();
        return {
          success: false,
          message: 'Failed to send message. Please try again.',
          error: result.error || result.errors?.[0]?.message || 'Unknown error',
          provider: 'Formspree'
        };
      }

    } catch (error) {
      console.error('Formspree submission error:', error);
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
        error: error instanceof Error ? error.message : 'Network error',
        provider: 'Formspree'
      };
    }
  }
}

/**
 * Netlify Forms integration (if deployed to Netlify)
 */
export class NetlifyFormsService {
  async submit(data: FormSubmissionData): Promise<FormResponse> {
    try {
      const formData = new FormData();
      
      // Netlify Forms requires form-name
      formData.append('form-name', 'contact');
      
      // Form data
      formData.append('name', data.name);
      formData.append('email', data.email);
      if (data.phone) formData.append('phone', data.phone);
      formData.append('subject', data.subject);
      formData.append('message', data.message);
      if (data.preferredContact) {
        formData.append('preferred-contact', data.preferredContact);
      }
      
      // Add Turnstile token
      if (data.turnstileToken) {
        formData.append('cf-turnstile-response', data.turnstileToken);
      }

      const response = await fetch('/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams(formData as any).toString()
      });

      if (response.ok) {
        return {
          success: true,
          message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
          provider: 'Netlify Forms'
        };
      } else {
        return {
          success: false,
          message: 'Failed to send message. Please try again.',
          error: `HTTP ${response.status}`,
          provider: 'Netlify Forms'
        };
      }

    } catch (error) {
      console.error('Netlify Forms submission error:', error);
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
        error: error instanceof Error ? error.message : 'Network error',
        provider: 'Netlify Forms'
      };
    }
  }
}

/**
 * EmailJS integration (free tier: 200 emails/month)
 */
export class EmailJSService {
  private serviceId: string;
  private templateId: string;
  private publicKey: string;
  
  constructor(serviceId: string, templateId: string, publicKey: string) {
    this.serviceId = serviceId;
    this.templateId = templateId;
    this.publicKey = publicKey;
  }

  async submit(data: FormSubmissionData): Promise<FormResponse> {
    try {
      // Load EmailJS if not already loaded
      if (typeof window !== 'undefined' && !(window as any).emailjs) {
        await this.loadEmailJS();
      }

      const emailjs = (window as any).emailjs;
      if (!emailjs) {
        throw new Error('EmailJS not available');
      }

      const templateParams = {
        from_name: data.name,
        from_email: data.email,
        phone: data.phone || 'Not provided',
        subject: data.subject,
        message: data.message,
        preferred_contact: data.preferredContact || 'email',
        to_email: 'info@cedarridge.com',
        reply_to: data.email
      };

      const response = await emailjs.send(
        this.serviceId,
        this.templateId,
        templateParams,
        this.publicKey
      );

      if (response.status === 200) {
        return {
          success: true,
          message: 'Thank you for your message! We\'ll get back to you within 24 hours.',
          provider: 'EmailJS'
        };
      } else {
        return {
          success: false,
          message: 'Failed to send message. Please try again.',
          error: response.text || 'Unknown error',
          provider: 'EmailJS'
        };
      }

    } catch (error) {
      console.error('EmailJS submission error:', error);
      return {
        success: false,
        message: 'Failed to send message. Please try again.',
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: 'EmailJS'
      };
    }
  }

  private async loadEmailJS(): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load EmailJS'));
      document.head.appendChild(script);
    });
  }
}

/**
 * Multi-provider form service with automatic fallback
 */
export class FormServiceManager {
  private providers: Array<{
    name: string;
    service: Web3FormsService | FormspreeService | NetlifyFormsService | EmailJSService;
    priority: number;
  }> = [];

  addProvider(
    name: string, 
    service: Web3FormsService | FormspreeService | NetlifyFormsService | EmailJSService, 
    priority: number = 1
  ) {
    this.providers.push({ name, service, priority });
    this.providers.sort((a, b) => a.priority - b.priority);
  }

  async submit(data: FormSubmissionData): Promise<FormResponse> {
    let lastError: string | undefined;

    for (const provider of this.providers) {
      try {
        console.log(`Attempting form submission via ${provider.name}...`);
        
        const result = await provider.service.submit(data);
        
        if (result.success) {
          console.log(`✅ Form submitted successfully via ${provider.name}`);
          return result;
        } else {
          console.warn(`❌ ${provider.name} failed:`, result.error);
          lastError = result.error;
          continue; // Try next provider
        }
      } catch (error) {
        console.error(`❌ ${provider.name} error:`, error);
        lastError = error instanceof Error ? error.message : 'Unknown error';
        continue; // Try next provider
      }
    }

    // All providers failed
    return {
      success: false,
      message: 'All form submission methods failed. Please email us directly at info@cedarridge.com.',
      error: lastError || 'All providers failed'
    };
  }

  getAvailableProviders(): string[] {
    return this.providers.map(p => p.name);
  }
}

/**
 * Form service configuration based on environment
 */
export function createFormService(): FormServiceManager {
  const manager = new FormServiceManager();

  // Configure providers based on available environment variables
  if (process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY) {
    manager.addProvider(
      'Web3Forms',
      new Web3FormsService(process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY),
      1 // Highest priority
    );
  }

  if (process.env.NEXT_PUBLIC_FORMSPREE_FORM_ID) {
    manager.addProvider(
      'Formspree',
      new FormspreeService(process.env.NEXT_PUBLIC_FORMSPREE_FORM_ID),
      2
    );
  }

  if (process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID && 
      process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID && 
      process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY) {
    manager.addProvider(
      'EmailJS',
      new EmailJSService(
        process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
        process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
      ),
      3
    );
  }

  // Add Netlify Forms if no other providers are configured
  if (manager.getAvailableProviders().length === 0) {
    manager.addProvider('Netlify Forms', new NetlifyFormsService(), 1);
  }

  return manager;
}

// Export singleton instance
export const formService = createFormService();
