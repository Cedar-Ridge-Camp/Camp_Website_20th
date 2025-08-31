/**
 * Robots.txt configuration for Cedar Ridge
 * Optimized for search engine crawling and sitemap discovery
 */

import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://cedarridge.com';
  
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/about',
          '/programs/',
          '/gallery/',
          '/contact',
          '/20th-anniversary',
          '/blog/',
          '/api/og/', // For dynamic OG image generation
        ],
        disallow: [
          '/api/',
          '/admin/',
          '/_next/',
          '/private/',
          '/temp/',
          '/downloads/private/',
          '/api/contact', // Prevent form endpoint crawling
          '/api/health', // Prevent health check crawling
          '*.json$',
          '/search', // If you have a search page, prevent crawling
          '/thank-you', // Thank you pages typically shouldn't be indexed
        ],
        crawlDelay: 1 // Be respectful to servers
      },
      // Special rules for different bots
      {
        userAgent: 'GPTBot',
        disallow: '/' // Prevent AI training on content if desired
      },
      {
        userAgent: 'ChatGPT-User',
        disallow: '/'
      },
      {
        userAgent: 'CCBot',
        disallow: '/'
      },
      {
        userAgent: 'anthropic-ai',
        disallow: '/'
      },
      {
        userAgent: 'Claude-Web',
        disallow: '/'
      },
      // Allow legitimate SEO bots
      {
        userAgent: 'Googlebot',
        allow: '/',
        crawlDelay: 0 // No delay for Google
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        crawlDelay: 1
      },
      {
        userAgent: 'Slurp', // Yahoo
        allow: '/',
        crawlDelay: 2
      },
      {
        userAgent: 'DuckDuckBot',
        allow: '/',
        crawlDelay: 1
      },
      // Social media bots
      {
        userAgent: 'facebookexternalhit',
        allow: '/' // Allow Facebook to crawl for previews
      },
      {
        userAgent: 'Twitterbot',
        allow: '/' // Allow Twitter to crawl for card previews
      },
      {
        userAgent: 'LinkedInBot',
        allow: '/'
      },
      // Block problematic crawlers
      {
        userAgent: [
          'AhrefsBot',
          'MJ12bot',
          'DotBot',
          'SemrushBot',
          'BLEXBot',
          'MegaIndex.ru',
          'PetalBot'
        ],
        disallow: '/'
      }
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-programs.xml`,
      `${baseUrl}/sitemap-blog.xml`,
      `${baseUrl}/sitemap-gallery.xml`
    ],
    host: baseUrl
  };
}

/**
 * Generate custom robots.txt for different environments
 */
export function generateRobotsForEnvironment(environment: 'development' | 'staging' | 'production'): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://cedarridge.com';
  
  switch (environment) {
    case 'development':
      return `# Development Environment - Block All Crawlers
User-agent: *
Disallow: /

# No sitemap for development
`;

    case 'staging':
      return `# Staging Environment - Block All Crawlers
User-agent: *
Disallow: /

# Block indexing of staging site
Noindex: /
`;

    case 'production':
    default:
      return `# Cedar Ridge Production - Optimized for SEO
User-agent: *
Allow: /
Allow: /about
Allow: /programs/
Allow: /gallery/
Allow: /contact
Allow: /20th-anniversary
Allow: /blog/
Allow: /api/og/

Disallow: /api/
Disallow: /admin/
Disallow: /_next/
Disallow: /private/
Disallow: /temp/
Disallow: /downloads/private/
Disallow: /api/contact
Disallow: /api/health
Disallow: *.json$
Disallow: /search
Disallow: /thank-you

# Block AI training bots
User-agent: GPTBot
Disallow: /

User-agent: ChatGPT-User
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /

# Optimize for major search engines
User-agent: Googlebot
Allow: /
Crawl-delay: 0

User-agent: Bingbot
Allow: /
Crawl-delay: 1

User-agent: Slurp
Allow: /
Crawl-delay: 2

User-agent: DuckDuckBot
Allow: /
Crawl-delay: 1

# Allow social media bots for previews
User-agent: facebookexternalhit
Allow: /

User-agent: Twitterbot
Allow: /

User-agent: LinkedInBot
Allow: /

# Block aggressive SEO crawlers
User-agent: AhrefsBot
Disallow: /

User-agent: MJ12bot
Disallow: /

User-agent: DotBot
Disallow: /

User-agent: SemrushBot
Disallow: /

User-agent: BLEXBot
Disallow: /

User-agent: MegaIndex.ru
Disallow: /

User-agent: PetalBot
Disallow: /

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml
Sitemap: ${baseUrl}/sitemap-programs.xml
Sitemap: ${baseUrl}/sitemap-blog.xml
Sitemap: ${baseUrl}/sitemap-gallery.xml

# Host
Host: ${baseUrl}
`;
  }
}

/**
 * Robots.txt validation utilities
 */
export function validateRobotsRules(rules: MetadataRoute.Robots['rules']): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  for (const rule of rules) {
    // Check user agent format
    if (!rule.userAgent || rule.userAgent === '') {
      errors.push('User-agent cannot be empty');
    }
    
    // Check for conflicting rules
    if (rule.allow && rule.disallow) {
      const allowPaths = Array.isArray(rule.allow) ? rule.allow : [rule.allow];
      const disallowPaths = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
      
      for (const allowPath of allowPaths) {
        for (const disallowPath of disallowPaths) {
          if (allowPath === disallowPath) {
            warnings.push(`Conflicting allow/disallow for path: ${allowPath}`);
          }
        }
      }
    }
    
    // Check crawl delay
    if (rule.crawlDelay !== undefined && rule.crawlDelay < 0) {
      errors.push('Crawl-delay cannot be negative');
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Check if a path is allowed by robots.txt rules
 */
export function isPathAllowed(
  path: string,
  userAgent: string,
  rules: MetadataRoute.Robots['rules']
): boolean {
  // Find applicable rules for the user agent
  const applicableRules = rules.filter(rule => {
    const agents = Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent];
    return agents.includes('*') || agents.includes(userAgent);
  });
  
  // Check each rule (more specific rules should come later)
  for (const rule of applicableRules.reverse()) {
    // Check disallow rules first
    if (rule.disallow) {
      const disallowPaths = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
      for (const disallowPath of disallowPaths) {
        if (pathMatches(path, disallowPath)) {
          return false;
        }
      }
    }
    
    // Check allow rules
    if (rule.allow) {
      const allowPaths = Array.isArray(rule.allow) ? rule.allow : [rule.allow];
      for (const allowPath of allowPaths) {
        if (pathMatches(path, allowPath)) {
          return true;
        }
      }
    }
  }
  
  // Default to allowed if no specific rule found
  return true;
}

/**
 * Check if a path matches a robots.txt pattern
 */
function pathMatches(path: string, pattern: string): boolean {
  // Handle wildcard patterns
  const regexPattern = pattern
    .replace(/\*/g, '.*')
    .replace(/\$/, '$');
  
  const regex = new RegExp(`^${regexPattern}`);
  return regex.test(path);
}

/**
 * Generate robots.txt meta tag for pages that should not be indexed
 */
export function generateRobotsMetaTag(options: {
  index?: boolean;
  follow?: boolean;
  noarchive?: boolean;
  nosnippet?: boolean;
  notranslate?: boolean;
  noimageindex?: boolean;
}): string {
  const directives: string[] = [];
  
  if (options.index === false) directives.push('noindex');
  if (options.follow === false) directives.push('nofollow');
  if (options.noarchive) directives.push('noarchive');
  if (options.nosnippet) directives.push('nosnippet');
  if (options.notranslate) directives.push('notranslate');
  if (options.noimageindex) directives.push('noimageindex');
  
  // Default to index, follow if nothing specified
  if (directives.length === 0) {
    directives.push('index', 'follow');
  }
  
  return directives.join(', ');
}
