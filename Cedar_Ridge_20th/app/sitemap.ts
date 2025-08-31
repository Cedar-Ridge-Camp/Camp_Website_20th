/**
 * Dynamic sitemap generation for Cedar Ridge
 * Generates comprehensive sitemap with proper priorities and change frequencies
 */

import { MetadataRoute } from 'next';

const SITE_URL = 'https://cedarridge.com';

// Static pages with their SEO priorities
const STATIC_PAGES = [
  {
    url: '',
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 1.0
  },
  {
    url: '/about',
    lastModified: new Date('2024-01-15'),
    changeFrequency: 'yearly' as const,
    priority: 0.8
  },
  {
    url: '/programs',
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.9
  },
  {
    url: '/gallery',
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7
  },
  {
    url: '/contact',
    lastModified: new Date('2024-01-01'),
    changeFrequency: 'yearly' as const,
    priority: 0.8
  },
  {
    url: '/20th-anniversary',
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.9
  },
  {
    url: '/privacy',
    lastModified: new Date('2024-01-01'),
    changeFrequency: 'yearly' as const,
    priority: 0.3
  },
  {
    url: '/terms',
    lastModified: new Date('2024-01-01'),
    changeFrequency: 'yearly' as const,
    priority: 0.3
  }
];

// Program pages (would be dynamic in real implementation)
const PROGRAM_PAGES = [
  {
    slug: 'summer-day-camps',
    name: 'Summer Day Camps',
    lastModified: new Date('2024-01-10'),
    priority: 0.8
  },
  {
    slug: 'overnight-retreats',
    name: 'Overnight Retreats',
    lastModified: new Date('2024-01-10'),
    priority: 0.8
  },
  {
    slug: 'leadership-training',
    name: 'Leadership Training',
    lastModified: new Date('2024-01-10'),
    priority: 0.8
  },
  {
    slug: 'environmental-education',
    name: 'Environmental Education',
    lastModified: new Date('2024-01-10'),
    priority: 0.7
  },
  {
    slug: 'wilderness-skills',
    name: 'Wilderness Skills',
    lastModified: new Date('2024-01-10'),
    priority: 0.7
  },
  {
    slug: 'team-building',
    name: 'Team Building',
    lastModified: new Date('2024-01-10'),
    priority: 0.7
  }
];

// Blog/article pages (would be fetched from CMS in real implementation)
const BLOG_PAGES = [
  {
    slug: '20-years-of-growth',
    lastModified: new Date('2024-01-20'),
    priority: 0.6
  },
  {
    slug: 'outdoor-education-benefits',
    lastModified: new Date('2024-01-15'),
    priority: 0.6
  },
  {
    slug: 'alumni-success-stories',
    lastModified: new Date('2024-01-10'),
    priority: 0.6
  },
  {
    slug: 'environmental-stewardship',
    lastModified: new Date('2024-01-05'),
    priority: 0.6
  }
];

export default function sitemap(): MetadataRoute.Sitemap {
  const sitemap: MetadataRoute.Sitemap = [];

  // Add static pages
  for (const page of STATIC_PAGES) {
    sitemap.push({
      url: `${SITE_URL}${page.url}`,
      lastModified: page.lastModified,
      changeFrequency: page.changeFrequency,
      priority: page.priority
    });
  }

  // Add program pages
  for (const program of PROGRAM_PAGES) {
    sitemap.push({
      url: `${SITE_URL}/programs/${program.slug}`,
      lastModified: program.lastModified,
      changeFrequency: 'monthly',
      priority: program.priority
    });
  }

  // Add blog pages
  for (const post of BLOG_PAGES) {
    sitemap.push({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.lastModified,
      changeFrequency: 'yearly',
      priority: post.priority
    });
  }

  // Add gallery sub-pages
  const GALLERY_CATEGORIES = [
    'summer-camps',
    'wilderness-adventures',
    'leadership-development',
    'environmental-projects',
    'alumni-reunions'
  ];

  for (const category of GALLERY_CATEGORIES) {
    sitemap.push({
      url: `${SITE_URL}/gallery/${category}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6
    });
  }

  return sitemap;
}

/**
 * Generate additional sitemaps for different content types
 * This would be used for large sites with many pages
 */
export async function generateProgramSitemap(): Promise<MetadataRoute.Sitemap> {
  // In a real implementation, this would fetch from your CMS/database
  const programs = await fetchAllPrograms();
  
  return programs.map(program => ({
    url: `${SITE_URL}/programs/${program.slug}`,
    lastModified: new Date(program.updatedAt),
    changeFrequency: 'monthly',
    priority: 0.8
  }));
}

export async function generateBlogSitemap(): Promise<MetadataRoute.Sitemap> {
  // In a real implementation, this would fetch from your CMS/database
  const posts = await fetchAllBlogPosts();
  
  return posts.map(post => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: 'yearly',
    priority: 0.6
  }));
}

// Placeholder functions for real CMS integration
async function fetchAllPrograms(): Promise<Array<{
  slug: string;
  updatedAt: string;
}>> {
  // This would integrate with your CMS (Sanity, Contentlayer, etc.)
  return PROGRAM_PAGES.map(p => ({
    slug: p.slug,
    updatedAt: p.lastModified.toISOString()
  }));
}

async function fetchAllBlogPosts(): Promise<Array<{
  slug: string;
  updatedAt: string;
}>> {
  // This would integrate with your CMS
  return BLOG_PAGES.map(p => ({
    slug: p.slug,
    updatedAt: p.lastModified.toISOString()
  }));
}

/**
 * SEO sitemap optimization utilities
 */
export function validateSitemapEntry(entry: {
  url: string;
  lastModified?: Date;
  changeFrequency?: string;
  priority?: number;
}): boolean {
  // Validate URL format
  try {
    new URL(entry.url);
  } catch {
    return false;
  }

  // Validate priority range
  if (entry.priority !== undefined && (entry.priority < 0 || entry.priority > 1)) {
    return false;
  }

  // Validate change frequency
  const validFrequencies = [
    'always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'
  ];
  
  if (entry.changeFrequency && !validFrequencies.includes(entry.changeFrequency)) {
    return false;
  }

  return true;
}

/**
 * Generate sitemap index for large sites
 */
export function generateSitemapIndex(): string {
  const sitemaps = [
    { loc: `${SITE_URL}/sitemap.xml`, lastmod: new Date().toISOString() },
    { loc: `${SITE_URL}/sitemap-programs.xml`, lastmod: new Date().toISOString() },
    { loc: `${SITE_URL}/sitemap-blog.xml`, lastmod: new Date().toISOString() },
    { loc: `${SITE_URL}/sitemap-gallery.xml`, lastmod: new Date().toISOString() }
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.map(sitemap => `  <sitemap>
    <loc>${sitemap.loc}</loc>
    <lastmod>${sitemap.lastmod}</lastmod>
  </sitemap>`).join('\n')}
</sitemapindex>`;
}
