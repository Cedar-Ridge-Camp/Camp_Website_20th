/**
 * Dynamic meta tag generation for Cedar Ridge
 * Implements Open Graph, Twitter Cards, and SEO optimization
 */

import { Metadata } from 'next';

// Base site configuration
export const SITE_CONFIG = {
  name: 'Cedar Ridge',
  title: 'Cedar Ridge - 20 Years of Outdoor Education Excellence',
  description: 'Celebrating 20 years of connecting youth with nature through transformative outdoor education programs. Summer camps, wilderness retreats, and leadership training.',
  url: 'https://cedarridge.com',
  siteName: 'Cedar Ridge',
  locale: 'en_US',
  type: 'website',
  
  // Social media
  social: {
    twitter: '@cedarridgecamp',
    facebook: 'cedarridgeoutdoor',
    instagram: 'cedarridgecamp',
    youtube: 'cedarridgeoutdoor'
  },
  
  // Contact information
  contact: {
    phone: '+1-555-123-4567',
    email: 'info@cedarridge.com',
    address: '123 Cedar Ridge Road, Mountain View, State 12345'
  },
  
  // Default images
  images: {
    og: '/images/og/default.jpg',
    twitter: '/images/og/twitter-default.jpg',
    favicon: '/favicon.ico',
    appleTouchIcon: '/icons/apple-touch-icon.png'
  }
} as const;

export interface PageMetaConfig {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  canonical?: string;
  type?: 'website' | 'article' | 'profile';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
  noIndex?: boolean;
  noFollow?: boolean;
}

/**
 * Generate comprehensive metadata for a page
 */
export function generateMetadata(config: PageMetaConfig): Metadata {
  const {
    title = SITE_CONFIG.title,
    description = SITE_CONFIG.description,
    keywords = [],
    image = SITE_CONFIG.images.og,
    imageAlt = SITE_CONFIG.description,
    canonical,
    type = 'website',
    publishedTime,
    modifiedTime,
    author,
    section,
    tags = [],
    noIndex = false,
    noFollow = false
  } = config;

  // Construct full title
  const fullTitle = title === SITE_CONFIG.title 
    ? title 
    : `${title} | ${SITE_CONFIG.siteName}`;

  // Ensure absolute URLs for images
  const absoluteImage = image.startsWith('http') 
    ? image 
    : `${SITE_CONFIG.url}${image}`;

  // Combine all keywords
  const allKeywords = [
    'Cedar Ridge',
    'outdoor education',
    '20th anniversary',
    'youth programs',
    'summer camps',
    'wilderness retreats',
    'nature connection',
    'leadership training',
    'environmental education',
    ...keywords
  ];

  // Build robots directive
  const robotsDirectives = [];
  if (noIndex) robotsDirectives.push('noindex');
  if (noFollow) robotsDirectives.push('nofollow');
  if (robotsDirectives.length === 0) {
    robotsDirectives.push('index', 'follow');
  }

  const metadata: Metadata = {
    // Basic SEO
    title: fullTitle,
    description,
    keywords: allKeywords.join(', '),
    
    // Robots
    robots: {
      index: !noIndex,
      follow: !noFollow,
      googleBot: {
        index: !noIndex,
        follow: !noFollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      }
    },

    // Canonical URL
    alternates: canonical ? {
      canonical
    } : undefined,

    // Open Graph
    openGraph: {
      type,
      title: fullTitle,
      description,
      url: canonical || SITE_CONFIG.url,
      siteName: SITE_CONFIG.siteName,
      locale: SITE_CONFIG.locale,
      images: [
        {
          url: absoluteImage,
          width: 1200,
          height: 630,
          alt: imageAlt,
          type: 'image/jpeg'
        }
      ],
      // Article-specific properties
      ...(type === 'article' && {
        publishedTime,
        modifiedTime,
        authors: author ? [author] : undefined,
        section,
        tags
      })
    },

    // Twitter Cards
    twitter: {
      card: 'summary_large_image',
      site: SITE_CONFIG.social.twitter,
      creator: SITE_CONFIG.social.twitter,
      title: fullTitle,
      description,
      images: [absoluteImage]
    },

    // Additional meta tags
    other: {
      // Verification tags (add when available)
      'google-site-verification': process.env.GOOGLE_SITE_VERIFICATION || '',
      'msvalidate.01': process.env.BING_SITE_VERIFICATION || '',
      
      // App-specific
      'application-name': SITE_CONFIG.siteName,
      'apple-mobile-web-app-title': SITE_CONFIG.siteName,
      'apple-mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-status-bar-style': 'default',
      'mobile-web-app-capable': 'yes',
      'theme-color': '#2A4C28',
      'msapplication-TileColor': '#2A4C28',
      
      // Contact information
      'contact-email': SITE_CONFIG.contact.email,
      'contact-phone': SITE_CONFIG.contact.phone,
      
      // Geographic information
      'geo.region': 'US-State',
      'geo.placename': 'Mountain View',
      'geo.position': '45.4215;-75.6972',
      'ICBM': '45.4215, -75.6972'
    }
  };

  return metadata;
}

/**
 * Pre-configured metadata for common pages
 */
export const PAGE_METADATA = {
  home: (): Metadata => generateMetadata({
    title: 'Cedar Ridge - 20 Years of Outdoor Education Excellence',
    description: 'Celebrating 20 years of connecting youth with nature through transformative outdoor education programs. Summer camps, wilderness retreats, and leadership training in a safe, inspiring environment.',
    keywords: [
      'outdoor education',
      'summer camps',
      '20th anniversary',
      'youth development',
      'nature programs',
      'wilderness education',
      'character building'
    ],
    image: '/images/og/home.jpg',
    imageAlt: 'Cedar Ridge outdoor education programs with youth learning in nature'
  }),

  about: (): Metadata => generateMetadata({
    title: 'About Cedar Ridge - Our Story & Mission',
    description: 'Learn about Cedar Ridge\'s 20-year journey in outdoor education. Our mission, values, experienced staff, and commitment to connecting youth with nature through transformative experiences.',
    keywords: [
      'about Cedar Ridge',
      'outdoor education mission',
      'experienced staff',
      'nature connection',
      'youth development philosophy'
    ],
    image: '/images/og/about.jpg',
    imageAlt: 'Cedar Ridge staff and facilities showcasing our outdoor education mission'
  }),

  programs: (): Metadata => generateMetadata({
    title: 'Outdoor Education Programs - Summer Camps & Retreats',
    description: 'Discover our comprehensive outdoor education programs: day camps, overnight retreats, leadership training, and specialized workshops for youth ages 6-18. Safe, fun, transformative experiences.',
    keywords: [
      'summer day camps',
      'overnight retreats',
      'leadership training',
      'youth programs',
      'outdoor skills',
      'environmental education',
      'ages 6-18'
    ],
    image: '/images/og/programs.jpg',
    imageAlt: 'Youth participating in Cedar Ridge outdoor education programs and activities'
  }),

  contact: (): Metadata => generateMetadata({
    title: 'Contact Cedar Ridge - Get in Touch',
    description: 'Contact Cedar Ridge for program information, enrollment questions, or to schedule a visit. Phone: (555) 123-4567. We\'re here to help plan your outdoor education experience.',
    keywords: [
      'contact Cedar Ridge',
      'program information',
      'enrollment',
      'visit Cedar Ridge',
      'outdoor education questions'
    ],
    image: '/images/og/contact.jpg',
    imageAlt: 'Cedar Ridge contact information and beautiful outdoor facility location'
  }),

  anniversary: (): Metadata => generateMetadata({
    title: '20th Anniversary Celebration - Two Decades of Excellence',
    description: 'Join us in celebrating 20 years of outdoor education excellence! Special anniversary events, alumni stories, program highlights, and our vision for the future.',
    keywords: [
      '20th anniversary',
      'anniversary celebration',
      'outdoor education milestone',
      'alumni stories',
      'Cedar Ridge history',
      'two decades'
    ],
    image: '/images/og/anniversary.jpg',
    imageAlt: 'Cedar Ridge 20th anniversary celebration with past and present participants'
  }),

  gallery: (): Metadata => generateMetadata({
    title: 'Photo Gallery - Cedar Ridge in Action',
    description: 'Experience Cedar Ridge through photos showcasing our outdoor education programs, beautiful natural setting, engaged youth, and memorable moments from 20 years of adventures.',
    keywords: [
      'photo gallery',
      'Cedar Ridge photos',
      'outdoor education images',
      'program activities',
      'natural setting',
      'youth adventures'
    ],
    image: '/images/og/gallery.jpg',
    imageAlt: 'Photo gallery showcasing Cedar Ridge outdoor education activities and natural beauty'
  })
} as const;

/**
 * Generate metadata for dynamic program pages
 */
export function generateProgramMetadata(program: {
  name: string;
  description: string;
  ageGroup: string;
  duration: string;
  highlights: string[];
}): Metadata {
  return generateMetadata({
    title: `${program.name} - ${program.ageGroup} Outdoor Program`,
    description: `${program.description} ${program.duration} program for ${program.ageGroup}. ${program.highlights.slice(0, 2).join(', ')} and more outdoor education activities.`,
    keywords: [
      program.name.toLowerCase(),
      program.ageGroup.toLowerCase(),
      'outdoor program',
      'youth education',
      ...program.highlights.map(h => h.toLowerCase())
    ],
    image: `/images/og/programs/${program.name.toLowerCase().replace(/\s+/g, '-')}.jpg`,
    imageAlt: `${program.name} outdoor education program for ${program.ageGroup}`
  });
}

/**
 * Generate metadata for blog/article pages
 */
export function generateArticleMetadata(article: {
  title: string;
  description: string;
  author: string;
  publishDate: string;
  modifiedDate?: string;
  tags: string[];
  category: string;
  image?: string;
}): Metadata {
  return generateMetadata({
    title: article.title,
    description: article.description,
    keywords: [
      ...article.tags,
      article.category,
      'outdoor education',
      'Cedar Ridge blog'
    ],
    image: article.image || '/images/og/blog-default.jpg',
    imageAlt: `${article.title} - Cedar Ridge outdoor education article`,
    type: 'article',
    publishedTime: article.publishDate,
    modifiedTime: article.modifiedDate,
    author: article.author,
    section: article.category,
    tags: article.tags
  });
}

/**
 * SEO-optimized URL slug generator
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim()
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Generate meta description from content
 */
export function generateMetaDescription(content: string, maxLength: number = 160): string {
  // Remove HTML tags and extra whitespace
  const cleanContent = content
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanContent.length <= maxLength) {
    return cleanContent;
  }

  // Truncate at word boundary
  const truncated = cleanContent.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  
  return lastSpace > 0 
    ? truncated.substring(0, lastSpace) + '...'
    : truncated + '...';
}
