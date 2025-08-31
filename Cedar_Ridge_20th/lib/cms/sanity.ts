/**
 * Sanity CMS client configuration for Cedar Ridge
 * Optimized for performance with ISR and edge caching
 */
import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';
import type { SanityImageSource } from '@sanity/image-url/lib/types/types';

// Environment configuration
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-01-01';
const useCdn = process.env.NODE_ENV === 'production';

// Create the client
export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn, // Enable CDN for production
  perspective: 'published', // Only published content
  stega: {
    enabled: false, // Disable stega encoding for production
    studioUrl: process.env.NEXT_PUBLIC_SANITY_STUDIO_URL
  }
});

// Image URL builder
const builder = imageUrlBuilder(sanityClient);

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}

// Content types for Cedar Ridge
export interface SanityDocument {
  _id: string;
  _type: string;
  _createdAt: string;
  _updatedAt: string;
  _rev: string;
}

export interface HeroContent extends SanityDocument {
  _type: 'heroContent';
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  backgroundImage: SanityImageSource;
  isActive: boolean;
}

export interface Program extends SanityDocument {
  _type: 'program';
  title: string;
  slug: { current: string };
  description: string;
  image: SanityImageSource;
  duration: string;
  capacity: number;
  ageRange: string;
  price: number;
  features: string[];
  category: 'summer' | 'winter' | 'year-round';
  isActive: boolean;
  order: number;
}

export interface GalleryImage extends SanityDocument {
  _type: 'galleryImage';
  title: string;
  image: SanityImageSource;
  caption?: string;
  category: string;
  year: number;
  isSpotlight: boolean;
  order: number;
}

export interface Announcement extends SanityDocument {
  _type: 'announcement';
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  isActive: boolean;
  expiresAt?: string;
  order: number;
}

export interface StaffMember extends SanityDocument {
  _type: 'staffMember';
  name: string;
  role: string;
  bio: string;
  image: SanityImageSource;
  email?: string;
  order: number;
}

export interface Event extends SanityDocument {
  _type: 'event';
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  image?: SanityImageSource;
  registrationLink?: string;
  capacity?: number;
  price?: number;
  isPublic: boolean;
}

// Query helpers with caching
export async function getHeroContent(): Promise<HeroContent | null> {
  try {
    const query = `*[_type == "heroContent" && isActive == true][0]`;
    return await sanityClient.fetch(query, {}, {
      cache: 'force-cache',
      next: { revalidate: 3600 } // Revalidate every hour
    });
  } catch (error) {
    console.error('Error fetching hero content:', error);
    return null;
  }
}

export async function getPrograms(category?: string): Promise<Program[]> {
  try {
    const filter = category ? `&& category == "${category}"` : '';
    const query = `*[_type == "program" && isActive == true ${filter}] | order(order asc, _createdAt desc)`;
    
    return await sanityClient.fetch(query, {}, {
      cache: 'force-cache',
      next: { revalidate: 1800 } // Revalidate every 30 minutes
    });
  } catch (error) {
    console.error('Error fetching programs:', error);
    return [];
  }
}

export async function getProgram(slug: string): Promise<Program | null> {
  try {
    const query = `*[_type == "program" && slug.current == $slug && isActive == true][0]`;
    return await sanityClient.fetch(query, { slug }, {
      cache: 'force-cache',
      next: { revalidate: 3600 }
    });
  } catch (error) {
    console.error('Error fetching program:', error);
    return null;
  }
}

export async function getGalleryImages(limit?: number, category?: string): Promise<GalleryImage[]> {
  try {
    const categoryFilter = category ? `&& category == "${category}"` : '';
    const limitClause = limit ? `[0...${limit}]` : '';
    const query = `*[_type == "galleryImage" ${categoryFilter}] | order(isSpotlight desc, order asc, year desc)${limitClause}`;
    
    return await sanityClient.fetch(query, {}, {
      cache: 'force-cache',
      next: { revalidate: 1800 }
    });
  } catch (error) {
    console.error('Error fetching gallery images:', error);
    return [];
  }
}

export async function getAnnouncements(): Promise<Announcement[]> {
  try {
    const query = `*[_type == "announcement" && isActive == true && (!defined(expiresAt) || expiresAt > now())] | order(order asc, _createdAt desc)`;
    return await sanityClient.fetch(query, {}, {
      cache: 'no-cache', // Always fresh for announcements
      next: { revalidate: 300 } // Revalidate every 5 minutes
    });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    return [];
  }
}

export async function getStaffMembers(): Promise<StaffMember[]> {
  try {
    const query = `*[_type == "staffMember"] | order(order asc, name asc)`;
    return await sanityClient.fetch(query, {}, {
      cache: 'force-cache',
      next: { revalidate: 7200 } // Revalidate every 2 hours
    });
  } catch (error) {
    console.error('Error fetching staff members:', error);
    return [];
  }
}

export async function getUpcomingEvents(limit = 5): Promise<Event[]> {
  try {
    const query = `*[_type == "event" && isPublic == true && startDate >= now()] | order(startDate asc)[0...${limit}]`;
    return await sanityClient.fetch(query, {}, {
      cache: 'force-cache',
      next: { revalidate: 900 } // Revalidate every 15 minutes
    });
  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    return [];
  }
}

// Webhook handler for ISR
export async function revalidateContent(type: string, slug?: string) {
  try {
    const paths = getRevalidationPaths(type, slug);
    
    // Revalidate specific paths
    for (const path of paths) {
      await fetch(`${process.env.NEXTAUTH_URL}/api/revalidate?path=${path}&secret=${process.env.REVALIDATE_SECRET}`);
    }
    
    console.log(`Revalidated paths for ${type}:`, paths);
  } catch (error) {
    console.error('Error revalidating content:', error);
  }
}

function getRevalidationPaths(type: string, slug?: string): string[] {
  const basePaths = ['/'];
  
  switch (type) {
    case 'heroContent':
      return basePaths;
    
    case 'program':
      const programPaths = ['/programs'];
      if (slug) programPaths.push(`/programs/${slug}`);
      return [...basePaths, ...programPaths];
    
    case 'galleryImage':
      return [...basePaths, '/gallery'];
    
    case 'announcement':
      return basePaths; // Announcements appear on homepage
    
    case 'staffMember':
      return [...basePaths, '/about'];
    
    case 'event':
      return [...basePaths, '/events'];
    
    default:
      return basePaths;
  }
}

// Image optimization helpers
export function getOptimizedImageUrl(
  source: SanityImageSource,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'auto' | 'webp' | 'avif';
    fit?: 'crop' | 'fill' | 'max' | 'min';
  } = {}
) {
  const {
    width = 800,
    height,
    quality = 85,
    format = 'auto',
    fit = 'crop'
  } = options;
  
  let imageBuilder = urlFor(source)
    .width(width)
    .quality(quality)
    .format(format)
    .fit(fit);
  
  if (height) {
    imageBuilder = imageBuilder.height(height);
  }
  
  return imageBuilder.url();
}

// Responsive image sets for different screen sizes
export function getResponsiveImageSet(source: SanityImageSource) {
  return {
    mobile: getOptimizedImageUrl(source, { width: 640 }),
    tablet: getOptimizedImageUrl(source, { width: 1024 }),
    desktop: getOptimizedImageUrl(source, { width: 1920 }),
    hero: getOptimizedImageUrl(source, { width: 2048, quality: 90 })
  };
}

// Preload critical images
export function preloadHeroImage(source: SanityImageSource) {
  if (typeof window !== 'undefined') {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = getOptimizedImageUrl(source, { width: 1920, quality: 90 });
    document.head.appendChild(link);
  }
}

// Content preview for draft mode
export const previewClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // Disable CDN for preview
  token: process.env.SANITY_API_TOKEN, // Read token for preview
  perspective: 'previewDrafts' // Include draft content
});

export async function getPreviewContent<T>(query: string, params = {}): Promise<T> {
  return previewClient.fetch(query, params);
}
