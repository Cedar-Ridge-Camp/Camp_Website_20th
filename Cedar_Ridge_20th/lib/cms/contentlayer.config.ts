/**
 * Contentlayer configuration for static MDX content
 * Handles pages that rarely change (About, History, Policies)
 */
import { defineDocumentType, makeSource } from 'contentlayer/source-files';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import { readingTime } from 'reading-time';

// Page document type for static pages
export const Page = defineDocumentType(() => ({
  name: 'Page',
  filePathPattern: 'pages/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: {
      type: 'string',
      description: 'The title of the page',
      required: true
    },
    description: {
      type: 'string',
      description: 'The description of the page',
      required: true
    },
    slug: {
      type: 'string',
      description: 'The URL slug for the page',
      required: false
    },
    publishedAt: {
      type: 'date',
      description: 'The date the page was published',
      required: false
    },
    updatedAt: {
      type: 'date', 
      description: 'The date the page was last updated',
      required: false
    },
    featured: {
      type: 'boolean',
      description: 'Whether the page is featured',
      default: false
    },
    draft: {
      type: 'boolean',
      description: 'Whether the page is a draft',
      default: false
    },
    seo: {
      type: 'nested',
      of: {
        title: { type: 'string' },
        description: { type: 'string' },
        keywords: { type: 'list', of: { type: 'string' } },
        ogImage: { type: 'string' }
      }
    },
    tableOfContents: {
      type: 'boolean',
      description: 'Whether to show table of contents',
      default: false
    }
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc.slug || doc._raw.sourceFileName.replace(/\.mdx$/, '')
    },
    url: {
      type: 'string',
      resolve: (doc) => {
        const slug = doc.slug || doc._raw.sourceFileName.replace(/\.mdx$/, '');
        return `/${slug}`;
      }
    },
    readingTime: {
      type: 'json',
      resolve: (doc) => readingTime(doc.body.raw)
    },
    lastModified: {
      type: 'date',
      resolve: () => new Date().toISOString()
    },
    headings: {
      type: 'json',
      resolve: async (doc) => {
        // Extract headings from markdown content
        const headingRegex = /^(#{1,6})\s+(.+)$/gm;
        const headings = [];
        let match;
        
        while ((match = headingRegex.exec(doc.body.raw)) !== null) {
          const level = match[1].length;
          const text = match[2].trim();
          const id = text.toLowerCase()
            .replace(/[^a-z0-9 -]/g, '')
            .replace(/\s+/g, '-');
          
          headings.push({
            level,
            text,
            id
          });
        }
        
        return headings;
      }
    }
  }
}));

// Blog post document type for news and updates
export const Post = defineDocumentType(() => ({
  name: 'Post',
  filePathPattern: 'blog/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: {
      type: 'string',
      description: 'The title of the post',
      required: true
    },
    description: {
      type: 'string',
      description: 'The description of the post',
      required: true
    },
    publishedAt: {
      type: 'date',
      description: 'The date the post was published',
      required: true
    },
    updatedAt: {
      type: 'date',
      description: 'The date the post was last updated',
      required: false
    },
    author: {
      type: 'string',
      description: 'The author of the post',
      required: true
    },
    category: {
      type: 'enum',
      options: ['news', 'programs', 'community', 'events'],
      description: 'The category of the post',
      required: true
    },
    tags: {
      type: 'list',
      of: { type: 'string' },
      description: 'Tags for the post'
    },
    featured: {
      type: 'boolean',
      description: 'Whether the post is featured',
      default: false
    },
    draft: {
      type: 'boolean',
      description: 'Whether the post is a draft',
      default: false
    },
    image: {
      type: 'string',
      description: 'The featured image URL',
      required: false
    },
    imageAlt: {
      type: 'string',
      description: 'Alt text for the featured image',
      required: false
    },
    seo: {
      type: 'nested',
      of: {
        title: { type: 'string' },
        description: { type: 'string' },
        keywords: { type: 'list', of: { type: 'string' } },
        ogImage: { type: 'string' }
      }
    }
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.sourceFileName.replace(/\.mdx$/, '')
    },
    url: {
      type: 'string',
      resolve: (doc) => `/blog/${doc._raw.sourceFileName.replace(/\.mdx$/, '')}`
    },
    readingTime: {
      type: 'json',
      resolve: (doc) => readingTime(doc.body.raw)
    },
    excerpt: {
      type: 'string',
      resolve: (doc) => {
        // Generate excerpt from first paragraph
        const firstParagraph = doc.body.raw
          .split('\n\n')[0]
          .replace(/#{1,6}\s+/, '') // Remove heading markers
          .replace(/\*\*(.+?)\*\*/g, '$1') // Remove bold markers
          .replace(/\*(.+?)\*/g, '$1') // Remove italic markers
          .replace(/\[(.+?)\]\(.+?\)/g, '$1'); // Remove link markers
        
        return firstParagraph.length > 160 
          ? firstParagraph.substring(0, 160) + '...'
          : firstParagraph;
      }
    }
  }
}));

// Legal document type for policies, terms, etc.
export const Legal = defineDocumentType(() => ({
  name: 'Legal',
  filePathPattern: 'legal/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: {
      type: 'string',
      description: 'The title of the legal document',
      required: true
    },
    effectiveDate: {
      type: 'date',
      description: 'When this version became effective',
      required: true
    },
    lastUpdated: {
      type: 'date',
      description: 'When this document was last updated',
      required: true
    },
    version: {
      type: 'string',
      description: 'Version number of the document',
      required: true
    },
    type: {
      type: 'enum',
      options: ['privacy', 'terms', 'cookies', 'liability', 'code-of-conduct'],
      description: 'Type of legal document',
      required: true
    }
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.sourceFileName.replace(/\.mdx$/, '')
    },
    url: {
      type: 'string',
      resolve: (doc) => `/legal/${doc._raw.sourceFileName.replace(/\.mdx$/, '')}`
    }
  }
}));

// FAQ document type
export const FAQ = defineDocumentType(() => ({
  name: 'FAQ',
  filePathPattern: 'faq/**/*.mdx',
  contentType: 'mdx',
  fields: {
    question: {
      type: 'string',
      description: 'The FAQ question',
      required: true
    },
    category: {
      type: 'enum',
      options: ['general', 'programs', 'registration', 'facilities', 'policies'],
      description: 'Category of the FAQ',
      required: true
    },
    order: {
      type: 'number',
      description: 'Order within the category',
      default: 0
    },
    featured: {
      type: 'boolean',
      description: 'Whether this FAQ is featured',
      default: false
    }
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.sourceFileName.replace(/\.mdx$/, '')
    },
    answer: {
      type: 'string',
      resolve: (doc) => doc.body.raw
    }
  }
}));

// Contentlayer configuration
export default makeSource({
  contentDirPath: './content',
  documentTypes: [Page, Post, Legal, FAQ],
  mdx: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: 'wrap',
          properties: {
            className: ['heading-link'],
            ariaLabel: 'Link to this section'
          }
        }
      ]
    ]
  },
  onSuccess: async (importData) => {
    console.log('✅ Contentlayer build completed successfully');
    
    // Generate search index for static content
    const { generateSearchIndex } = await import('./search-index');
    await generateSearchIndex(importData);
  },
  onUnknownDocuments: 'skip-warn'
});

// Helper functions for querying content
export function getAllPages() {
  const { allPages } = require('contentlayer/generated');
  return allPages
    .filter((page: any) => !page.draft)
    .sort((a: any, b: any) => new Date(b.publishedAt || b.lastModified).getTime() - new Date(a.publishedAt || a.lastModified).getTime());
}

export function getAllPosts() {
  const { allPosts } = require('contentlayer/generated');
  return allPosts
    .filter((post: any) => !post.draft && new Date(post.publishedAt) <= new Date())
    .sort((a: any, b: any) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

export function getPostsByCategory(category: string) {
  return getAllPosts().filter((post: any) => post.category === category);
}

export function getFeaturedPosts(limit = 3) {
  return getAllPosts()
    .filter((post: any) => post.featured)
    .slice(0, limit);
}

export function getAllFAQs() {
  const { allFAQs } = require('contentlayer/generated');
  return allFAQs.sort((a: any, b: any) => a.order - b.order);
}

export function getFAQsByCategory(category: string) {
  return getAllFAQs().filter((faq: any) => faq.category === category);
}

export function getAllLegal() {
  const { allLegals } = require('contentlayer/generated');
  return allLegals.sort((a: any, b: any) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
}
