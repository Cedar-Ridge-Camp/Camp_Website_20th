/**
 * Form validation schemas using Zod
 * Provides type-safe validation for all Cedar Ridge forms
 */
import { z } from 'zod';

// Base validation schemas
const phoneRegex = /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
const nameRegex = /^[a-zA-Z\s'-]+$/;

// Contact form schema
export const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  phone: z
    .string()
    .regex(phoneRegex, 'Please enter a valid phone number (e.g., (555) 123-4567)')
    .optional()
    .or(z.literal('')),
  
  subject: z
    .string()
    .min(5, 'Subject must be at least 5 characters')
    .max(200, 'Subject must be less than 200 characters'),
  
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message must be less than 2000 characters'),
  
  preferredContact: z
    .enum(['email', 'phone', 'either'])
    .default('email'),
  
  // Honeypot field for spam prevention
  website: z.string().max(0, 'Spam detection triggered').optional(),
  
  // Consent checkbox
  consent: z
    .boolean()
    .refine(val => val === true, 'You must agree to our privacy policy')
});

// Program inquiry form schema
export const programInquirySchema = z.object({
  parentName: z
    .string()
    .min(2, 'Parent name must be at least 2 characters')
    .max(100, 'Parent name must be less than 100 characters')
    .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  childName: z
    .string()
    .min(2, 'Child name must be at least 2 characters')
    .max(100, 'Child name must be less than 100 characters')
    .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  childAge: z
    .number()
    .min(5, 'Child must be at least 5 years old')
    .max(17, 'Child must be under 18 years old'),
  
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  phone: z
    .string()
    .regex(phoneRegex, 'Please enter a valid phone number'),
  
  program: z
    .string()
    .min(1, 'Please select a program'),
  
  session: z
    .string()
    .min(1, 'Please select a session'),
  
  specialNeeds: z
    .string()
    .max(1000, 'Special needs information must be less than 1000 characters')
    .optional(),
  
  emergencyContact: z.object({
    name: z
      .string()
      .min(2, 'Emergency contact name must be at least 2 characters')
      .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
    phone: z
      .string()
      .regex(phoneRegex, 'Please enter a valid emergency contact phone number'),
    relationship: z
      .string()
      .min(2, 'Please specify the relationship')
  }),
  
  medicalInfo: z
    .string()
    .max(1000, 'Medical information must be less than 1000 characters')
    .optional(),
  
  // Honeypot field
  website: z.string().max(0).optional(),
  
  // Required consents
  medicalConsent: z
    .boolean()
    .refine(val => val === true, 'Medical consent is required'),
  
  photoConsent: z
    .boolean()
    .default(false),
  
  privacyConsent: z
    .boolean()
    .refine(val => val === true, 'Privacy policy agreement is required')
});

// Newsletter signup schema
export const newsletterSchema = z.object({
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .optional(),
  
  interests: z
    .array(z.enum(['summer-programs', 'winter-retreats', 'family-events', 'community-news']))
    .min(1, 'Please select at least one interest')
    .default(['community-news']),
  
  // Honeypot field
  website: z.string().max(0).optional(),
  
  consent: z
    .boolean()
    .refine(val => val === true, 'You must agree to receive our newsletter')
});

// Event registration schema
export const eventRegistrationSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  phone: z
    .string()
    .regex(phoneRegex, 'Please enter a valid phone number'),
  
  eventId: z
    .string()
    .min(1, 'Event ID is required'),
  
  attendeeCount: z
    .number()
    .min(1, 'At least one attendee is required')
    .max(10, 'Maximum 10 attendees per registration'),
  
  attendees: z
    .array(z.object({
      name: z
        .string()
        .min(2, 'Attendee name must be at least 2 characters')
        .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
      age: z
        .number()
        .min(0, 'Age must be a positive number')
        .max(120, 'Please enter a valid age')
        .optional(),
      dietaryRestrictions: z
        .string()
        .max(200, 'Dietary restrictions must be less than 200 characters')
        .optional()
    }))
    .min(1, 'At least one attendee is required'),
  
  specialRequests: z
    .string()
    .max(500, 'Special requests must be less than 500 characters')
    .optional(),
  
  // Honeypot field
  website: z.string().max(0).optional(),
  
  // Terms agreement
  termsAccepted: z
    .boolean()
    .refine(val => val === true, 'You must accept the terms and conditions')
});

// Volunteer application schema
export const volunteerApplicationSchema = z.object({
  personalInfo: z.object({
    firstName: z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
    
    lastName: z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .regex(nameRegex, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
    
    email: z
      .string()
      .email('Please enter a valid email address'),
    
    phone: z
      .string()
      .regex(phoneRegex, 'Please enter a valid phone number'),
    
    dateOfBirth: z
      .string()
      .refine(val => {
        const date = new Date(val);
        const age = new Date().getFullYear() - date.getFullYear();
        return age >= 16;
      }, 'Volunteers must be at least 16 years old'),
    
    address: z.object({
      street: z.string().min(5, 'Street address is required'),
      city: z.string().min(2, 'City is required'),
      state: z.string().min(2, 'State is required'),
      zipCode: z.string().regex(/^\d{5}(-\d{4})?$/, 'Please enter a valid ZIP code')
    })
  }),
  
  availability: z.object({
    preferredDays: z
      .array(z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']))
      .min(1, 'Please select at least one day'),
    
    preferredTimes: z
      .array(z.enum(['morning', 'afternoon', 'evening']))
      .min(1, 'Please select at least one time period'),
    
    startDate: z
      .string()
      .refine(val => new Date(val) >= new Date(), 'Start date must be in the future')
  }),
  
  interests: z
    .array(z.enum(['childcare', 'maintenance', 'kitchen', 'activities', 'administration', 'events']))
    .min(1, 'Please select at least one area of interest'),
  
  experience: z
    .string()
    .min(10, 'Please provide some details about your relevant experience')
    .max(2000, 'Experience description must be less than 2000 characters'),
  
  references: z
    .array(z.object({
      name: z.string().min(2, 'Reference name is required'),
      relationship: z.string().min(2, 'Relationship is required'),
      phone: z.string().regex(phoneRegex, 'Valid phone number required'),
      email: z.string().email('Valid email required').optional()
    }))
    .min(2, 'Please provide at least 2 references')
    .max(3, 'Maximum 3 references allowed'),
  
  backgroundCheck: z
    .boolean()
    .refine(val => val === true, 'You must consent to a background check'),
  
  // Honeypot field
  website: z.string().max(0).optional()
});

// Form submission result types
export type FormResult = {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
  data?: any;
};

// Type inference for form data
export type ContactFormData = z.infer<typeof contactFormSchema>;
export type ProgramInquiryData = z.infer<typeof programInquirySchema>;
export type NewsletterData = z.infer<typeof newsletterSchema>;
export type EventRegistrationData = z.infer<typeof eventRegistrationSchema>;
export type VolunteerApplicationData = z.infer<typeof volunteerApplicationSchema>;

// Validation helper function
export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string[]> } {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string[]> = {};
      
      error.errors.forEach((err) => {
        const path = err.path.join('.');
        if (!errors[path]) {
          errors[path] = [];
        }
        errors[path].push(err.message);
      });
      
      return { success: false, errors };
    }
    
    return { 
      success: false, 
      errors: { general: ['An unexpected validation error occurred'] } 
    };
  }
}

// Sanitization helpers
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .replace(/on\w+=/gi, ''); // Remove event handlers
}

export function sanitizeFormData<T extends Record<string, any>>(data: T): T {
  const sanitized = { ...data };
  
  for (const [key, value] of Object.entries(sanitized)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeFormData(value);
    }
  }
  
  return sanitized;
}
