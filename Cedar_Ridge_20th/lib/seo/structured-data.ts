/**
 * JSON-LD structured data schemas for Cedar Ridge
 * Implements Organization, LocalBusiness, and Event schemas for enhanced SEO
 */

import { Organization, LocalBusiness, Event, WithContext } from 'schema-dts';

// Base organization data for Cedar Ridge
const BASE_ORGANIZATION_DATA = {
  '@type': 'Organization' as const,
  '@id': 'https://cedarridge.com/#organization',
  name: 'Cedar Ridge',
  alternateName: 'Cedar Ridge Outdoor Programs',
  description: 'Premier outdoor education and adventure programs celebrating 20 years of connecting youth with nature through transformative experiences.',
  url: 'https://cedarridge.com',
  logo: {
    '@type': 'ImageObject' as const,
    url: 'https://cedarridge.com/images/logo-512.png',
    width: 512,
    height: 512,
    caption: 'Cedar Ridge Logo'
  },
  image: [
    'https://cedarridge.com/images/hero-main.jpg',
    'https://cedarridge.com/images/gallery/camp-overview.jpg',
    'https://cedarridge.com/images/gallery/activities.jpg'
  ],
  sameAs: [
    'https://www.facebook.com/cedarridgeoutdoor',
    'https://www.instagram.com/cedarridgecamp',
    'https://www.youtube.com/cedarridgeoutdoor'
  ],
  contactPoint: {
    '@type': 'ContactPoint' as const,
    telephone: '+1-555-123-4567',
    contactType: 'customer service',
    availableLanguage: 'English',
    areaServed: 'North America'
  },
  foundingDate: '2004',
  slogan: 'Connecting Youth with Nature for 20 Years'
};

/**
 * Generate Organization structured data
 */
export function generateOrganizationSchema(): WithContext<Organization> {
  return {
    '@context': 'https://schema.org',
    ...BASE_ORGANIZATION_DATA,
    '@type': 'Organization',
    founder: {
      '@type': 'Person',
      name: 'Cedar Ridge Founders' // Replace with actual founder names
    },
    numberOfEmployees: {
      '@type': 'QuantitativeValue',
      value: '25-50'
    },
    award: [
      'Excellence in Outdoor Education 2020',
      'Youth Development Leadership Award 2019',
      'Environmental Stewardship Recognition 2018'
    ],
    knowsAbout: [
      'Outdoor Education',
      'Youth Development',
      'Environmental Conservation',
      'Adventure Programming',
      'Leadership Training',
      'Team Building',
      'Wilderness Skills',
      'Nature Connection'
    ]
  };
}

/**
 * Generate LocalBusiness structured data
 */
export function generateLocalBusinessSchema(): WithContext<LocalBusiness> {
  return {
    '@context': 'https://schema.org',
    ...BASE_ORGANIZATION_DATA,
    '@type': 'LocalBusiness',
    '@id': 'https://cedarridge.com/#localbusiness',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '123 Cedar Ridge Road',
      addressLocality: 'Mountain View',
      addressRegion: 'State',
      postalCode: '12345',
      addressCountry: 'US'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 45.4215,
      longitude: -75.6972
    },
    telephone: '+1-555-123-4567',
    email: 'info@cedarridge.com',
    priceRange: '$$',
    currenciesAccepted: 'USD',
    paymentAccepted: 'Cash, Credit Card, Check, Online Payment',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00'
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday', 'Sunday'],
        opens: '09:00',
        closes: '16:00'
      }
    ],
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: 4.8,
      reviewCount: 127,
      bestRating: 5,
      worstRating: 1
    },
    review: [
      {
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: 'Sarah M.'
        },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: 5,
          bestRating: 5
        },
        reviewBody: 'Incredible experience for our daughter! The staff is knowledgeable, caring, and truly passionate about outdoor education. Highly recommend Cedar Ridge!',
        datePublished: '2024-01-15'
      }
    ],
    serviceArea: {
      '@type': 'GeoCircle',
      geoMidpoint: {
        '@type': 'GeoCoordinates',
        latitude: 45.4215,
        longitude: -75.6972
      },
      geoRadius: '100 mi'
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Cedar Ridge Programs',
      itemListElement: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Summer Day Camps',
            description: 'Full-day outdoor adventure programs for youth ages 6-16'
          }
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Overnight Retreats',
            description: 'Multi-day wilderness experiences with camping and skill development'
          }
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Leadership Training',
            description: 'Advanced programs for teens developing outdoor leadership skills'
          }
        }
      ]
    }
  };
}

/**
 * Generate Event structured data for 20th Anniversary
 */
export function generate20thAnniversaryEventSchema(): WithContext<Event> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': 'https://cedarridge.com/20th-anniversary/#event',
    name: 'Cedar Ridge 20th Anniversary Celebration',
    description: 'Join us for a special celebration marking 20 years of outdoor education excellence. Activities include alumni reunions, nature walks, skill demonstrations, and community festivities.',
    startDate: '2024-07-15T10:00:00-04:00',
    endDate: '2024-07-15T18:00:00-04:00',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: 'Cedar Ridge Outdoor Center',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '123 Cedar Ridge Road',
        addressLocality: 'Mountain View',
        addressRegion: 'State',
        postalCode: '12345',
        addressCountry: 'US'
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 45.4215,
        longitude: -75.6972
      }
    },
    organizer: {
      '@type': 'Organization',
      name: 'Cedar Ridge',
      url: 'https://cedarridge.com'
    },
    performer: [
      {
        '@type': 'Person',
        name: 'Cedar Ridge Staff Team'
      }
    ],
    offers: [
      {
        '@type': 'Offer',
        name: 'General Admission',
        price: 0,
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        validFrom: '2024-01-01T00:00:00-05:00'
      }
    ],
    image: [
      'https://cedarridge.com/images/events/20th-anniversary-hero.jpg',
      'https://cedarridge.com/images/events/anniversary-activities.jpg'
    ],
    keywords: [
      '20th anniversary',
      'outdoor education',
      'family event',
      'nature celebration',
      'community gathering',
      'Cedar Ridge'
    ],
    audience: {
      '@type': 'Audience',
      audienceType: 'Families, Alumni, Community Members'
    },
    isAccessibleForFree: true,
    inLanguage: 'en-US'
  };
}

/**
 * Generate Program Event structured data
 */
export function generateProgramEventSchema(program: {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  ageGroup: string;
  price: number;
  maxParticipants?: number;
}): WithContext<Event> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: program.name,
    description: program.description,
    startDate: program.startDate,
    endDate: program.endDate,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: 'Cedar Ridge Outdoor Center',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '123 Cedar Ridge Road',
        addressLocality: 'Mountain View',
        addressRegion: 'State',
        postalCode: '12345',
        addressCountry: 'US'
      }
    },
    organizer: {
      '@type': 'Organization',
      name: 'Cedar Ridge',
      url: 'https://cedarridge.com'
    },
    offers: {
      '@type': 'Offer',
      price: program.price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      validFrom: new Date().toISOString()
    },
    audience: {
      '@type': 'Audience',
      audienceType: `Youth ${program.ageGroup}`
    },
    maximumAttendeeCapacity: program.maxParticipants || 20,
    keywords: [
      'outdoor education',
      'youth program',
      'nature',
      'adventure',
      'skill development',
      program.ageGroup
    ],
    inLanguage: 'en-US'
  };
}

/**
 * Generate FAQ structured data
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  };
}

/**
 * Generate Breadcrumb structured data
 */
export function generateBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((breadcrumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: breadcrumb.name,
      item: breadcrumb.url
    }))
  };
}

/**
 * Generate Article structured data for blog posts
 */
export function generateArticleSchema(article: {
  title: string;
  description: string;
  author: string;
  publishDate: string;
  modifiedDate?: string;
  imageUrl: string;
  url: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    author: {
      '@type': 'Person',
      name: article.author
    },
    publisher: {
      '@type': 'Organization',
      name: 'Cedar Ridge',
      logo: {
        '@type': 'ImageObject',
        url: 'https://cedarridge.com/images/logo-512.png'
      }
    },
    datePublished: article.publishDate,
    dateModified: article.modifiedDate || article.publishDate,
    image: {
      '@type': 'ImageObject',
      url: article.imageUrl,
      width: 1200,
      height: 630
    },
    url: article.url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': article.url
    }
  };
}

/**
 * Helper to safely stringify JSON-LD
 */
export function safeJsonLd(data: any): string {
  return JSON.stringify(data, null, 0)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Common structured data for all pages
 */
export function getBaseStructuredData() {
  return [
    generateOrganizationSchema(),
    generateLocalBusinessSchema()
  ];
}
