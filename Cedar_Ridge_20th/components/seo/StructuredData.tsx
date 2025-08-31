/**
 * Structured Data component for Cedar Ridge
 * Renders JSON-LD schemas for enhanced SEO and rich snippets
 */

import { 
  generateOrganizationSchema,
  generateLocalBusinessSchema,
  generate20thAnniversaryEventSchema,
  generateProgramEventSchema,
  generateFAQSchema,
  generateBreadcrumbSchema,
  generateArticleSchema,
  safeJsonLd
} from '@/lib/seo/structured-data';

interface StructuredDataProps {
  type: 'organization' | 'local-business' | 'anniversary-event' | 'program-event' | 'faq' | 'breadcrumb' | 'article';
  data?: any;
}

/**
 * Base structured data component
 */
export function StructuredData({ type, data }: StructuredDataProps) {
  let schema;

  switch (type) {
    case 'organization':
      schema = generateOrganizationSchema();
      break;
    
    case 'local-business':
      schema = generateLocalBusinessSchema();
      break;
    
    case 'anniversary-event':
      schema = generate20thAnniversaryEventSchema();
      break;
    
    case 'program-event':
      if (!data) return null;
      schema = generateProgramEventSchema(data);
      break;
    
    case 'faq':
      if (!data) return null;
      schema = generateFAQSchema(data);
      break;
    
    case 'breadcrumb':
      if (!data) return null;
      schema = generateBreadcrumbSchema(data);
      break;
    
    case 'article':
      if (!data) return null;
      schema = generateArticleSchema(data);
      break;
    
    default:
      return null;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: safeJsonLd(schema)
      }}
    />
  );
}

/**
 * Organization structured data (for all pages)
 */
export function OrganizationStructuredData() {
  return <StructuredData type="organization" />;
}

/**
 * Local Business structured data (for contact/location pages)
 */
export function LocalBusinessStructuredData() {
  return <StructuredData type="local-business" />;
}

/**
 * 20th Anniversary Event structured data
 */
export function AnniversaryEventStructuredData() {
  return <StructuredData type="anniversary-event" />;
}

/**
 * Program Event structured data
 */
export function ProgramEventStructuredData({
  name,
  description,
  startDate,
  endDate,
  ageGroup,
  price,
  maxParticipants
}: {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  ageGroup: string;
  price: number;
  maxParticipants?: number;
}) {
  return (
    <StructuredData
      type="program-event"
      data={{
        name,
        description,
        startDate,
        endDate,
        ageGroup,
        price,
        maxParticipants
      }}
    />
  );
}

/**
 * FAQ structured data
 */
export function FAQStructuredData({
  faqs
}: {
  faqs: Array<{ question: string; answer: string }>;
}) {
  return <StructuredData type="faq" data={faqs} />;
}

/**
 * Breadcrumb structured data
 */
export function BreadcrumbStructuredData({
  breadcrumbs
}: {
  breadcrumbs: Array<{ name: string; url: string }>;
}) {
  return <StructuredData type="breadcrumb" data={breadcrumbs} />;
}

/**
 * Article structured data (for blog posts)
 */
export function ArticleStructuredData({
  title,
  description,
  author,
  publishDate,
  modifiedDate,
  imageUrl,
  url
}: {
  title: string;
  description: string;
  author: string;
  publishDate: string;
  modifiedDate?: string;
  imageUrl: string;
  url: string;
}) {
  return (
    <StructuredData
      type="article"
      data={{
        title,
        description,
        author,
        publishDate,
        modifiedDate,
        imageUrl,
        url
      }}
    />
  );
}

/**
 * Combined structured data for homepage
 */
export function HomepageStructuredData() {
  return (
    <>
      <OrganizationStructuredData />
      <LocalBusinessStructuredData />
      <AnniversaryEventStructuredData />
      <FAQStructuredData
        faqs={[
          {
            question: 'What age groups do Cedar Ridge programs serve?',
            answer: 'Cedar Ridge offers programs for youth ages 6-18, with age-appropriate activities and supervision for each group. Our programs are designed to meet the developmental needs and interests of different age ranges.'
          },
          {
            question: 'What safety measures are in place?',
            answer: 'Safety is our top priority. All staff are certified in first aid and CPR, we maintain low camper-to-staff ratios, conduct thorough risk assessments, and have emergency procedures in place. Our facility is regularly inspected and meets all safety standards.'
          },
          {
            question: 'What should participants bring to programs?',
            answer: 'We provide a detailed packing list for each program. Generally, participants should bring weather-appropriate clothing, water bottle, lunch (for day programs), any required medications, and a positive attitude for outdoor adventure!'
          },
          {
            question: 'Are scholarships or financial assistance available?',
            answer: 'Yes! Cedar Ridge is committed to making outdoor education accessible. We offer need-based scholarships and payment plans. Contact us to discuss options that work for your family.'
          },
          {
            question: 'How do I register for a program?',
            answer: 'Registration is easy! You can sign up online through our website, call us at (555) 123-4567, or visit our facility. We recommend registering early as programs fill up quickly, especially our popular summer camps.'
          }
        ]}
      />
    </>
  );
}

/**
 * Combined structured data for program pages
 */
export function ProgramPageStructuredData({
  programName,
  programDescription,
  ageGroup,
  relatedFAQs
}: {
  programName: string;
  programDescription: string;
  ageGroup: string;
  relatedFAQs?: Array<{ question: string; answer: string }>;
}) {
  return (
    <>
      <OrganizationStructuredData />
      {relatedFAQs && <FAQStructuredData faqs={relatedFAQs} />}
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'Home', url: 'https://cedarridge.com' },
          { name: 'Programs', url: 'https://cedarridge.com/programs' },
          { name: programName, url: `https://cedarridge.com/programs/${programName.toLowerCase().replace(/\s+/g, '-')}` }
        ]}
      />
    </>
  );
}

/**
 * Combined structured data for blog pages
 */
export function BlogPageStructuredData({
  article,
  breadcrumbs
}: {
  article: {
    title: string;
    description: string;
    author: string;
    publishDate: string;
    modifiedDate?: string;
    imageUrl: string;
    url: string;
  };
  breadcrumbs: Array<{ name: string; url: string }>;
}) {
  return (
    <>
      <OrganizationStructuredData />
      <ArticleStructuredData {...article} />
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
    </>
  );
}

/**
 * Contact page structured data
 */
export function ContactPageStructuredData() {
  return (
    <>
      <OrganizationStructuredData />
      <LocalBusinessStructuredData />
      <FAQStructuredData
        faqs={[
          {
            question: 'What are your office hours?',
            answer: 'Our office is open Monday-Friday 8:00 AM - 5:00 PM, and weekends 9:00 AM - 4:00 PM. During summer camp season, we have extended hours to better serve families.'
          },
          {
            question: 'How can I schedule a facility tour?',
            answer: 'We love showing families our facility! You can schedule a tour by calling (555) 123-4567, emailing info@cedarridge.com, or using our online contact form. Tours are available most days by appointment.'
          },
          {
            question: 'Do you offer group rates for schools or organizations?',
            answer: 'Yes! We offer special group rates and custom programs for schools, scout groups, and other youth organizations. Contact us to discuss your group\'s needs and pricing options.'
          }
        ]}
      />
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'Home', url: 'https://cedarridge.com' },
          { name: 'Contact', url: 'https://cedarridge.com/contact' }
        ]}
      />
    </>
  );
}

/**
 * About page structured data
 */
export function AboutPageStructuredData() {
  return (
    <>
      <OrganizationStructuredData />
      <FAQStructuredData
        faqs={[
          {
            question: 'How long has Cedar Ridge been operating?',
            answer: 'Cedar Ridge has been providing outdoor education programs for 20 years, since 2004. We\'ve grown from a small local program to a recognized leader in youth outdoor education.'
          },
          {
            question: 'What makes Cedar Ridge different from other camps?',
            answer: 'Our focus on environmental education, small group sizes, highly trained staff, and commitment to character development sets us apart. We emphasize not just fun activities, but meaningful learning and personal growth.'
          },
          {
            question: 'What certifications do your staff have?',
            answer: 'All our staff are certified in First Aid and CPR. Many hold additional certifications in Wilderness First Responder, Leave No Trace, and specialized outdoor skills. Our program directors have degrees in outdoor education or related fields.'
          }
        ]}
      />
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'Home', url: 'https://cedarridge.com' },
          { name: 'About', url: 'https://cedarridge.com/about' }
        ]}
      />
    </>
  );
}
