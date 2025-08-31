/**
 * Dynamic Open Graph image generation for Cedar Ridge
 * Creates optimized social media preview images
 */

import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

// OG image dimensions (optimal for social media)
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

// Brand colors matching Cedar Ridge design system
const COLORS = {
  forest: '#2A4C28',
  forestLight: '#3A5C38',
  copper: '#B86F50',
  copperLight: '#C87F60',
  cream: '#F7F7F5',
  white: '#FFFFFF'
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Get parameters from URL
    const title = searchParams.get('title') || 'Cedar Ridge';
    const subtitle = searchParams.get('subtitle') || '20 Years of Outdoor Education Excellence';
    const type = searchParams.get('type') || 'default'; // default, program, blog, event
    const image = searchParams.get('image'); // Background image URL
    const author = searchParams.get('author'); // For blog posts
    const date = searchParams.get('date'); // For events/blog posts

    // Load fonts
    const interSemiBold = await fetch(
      new URL('../../../public/fonts/Inter-SemiBold.ttf', import.meta.url)
    ).then((res) => res.arrayBuffer());

    const interRegular = await fetch(
      new URL('../../../public/fonts/Inter-Regular.ttf', import.meta.url)
    ).then((res) => res.arrayBuffer());

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: `linear-gradient(135deg, ${COLORS.forest} 0%, ${COLORS.forestLight} 100%)`,
            fontFamily: 'Inter',
            position: 'relative',
          }}
        >
          {/* Background pattern/image */}
          {image ? (
            <img
              src={image}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.3,
              }}
              alt=""
            />
          ) : (
            // Subtle pattern overlay
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'radial-gradient(circle at 25% 25%, rgba(184, 111, 80, 0.1) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(184, 111, 80, 0.05) 0%, transparent 50%)',
              }}
            />
          )}

          {/* Content overlay */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(42, 76, 40, 0.8)',
            }}
          />

          {/* Main content */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              maxWidth: '900px',
              padding: '60px',
              zIndex: 1,
            }}
          >
            {/* Logo/Brand mark */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: '40px',
              }}
            >
              {/* Simple tree icon */}
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  background: COLORS.copper,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: '20px',
                }}
              >
                <div
                  style={{
                    color: COLORS.white,
                    fontSize: '30px',
                    fontWeight: 'bold',
                  }}
                >
                  🌲
                </div>
              </div>
              
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    color: COLORS.white,
                    fontSize: '28px',
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
                >
                  Cedar Ridge
                </div>
                {type === 'default' && (
                  <div
                    style={{
                      color: COLORS.copper,
                      fontSize: '16px',
                      fontWeight: 400,
                    }}
                  >
                    20 Years of Excellence
                  </div>
                )}
              </div>
            </div>

            {/* Main title */}
            <h1
              style={{
                fontSize: title.length > 50 ? '48px' : '64px',
                fontWeight: 600,
                color: COLORS.white,
                lineHeight: 1.1,
                marginBottom: '20px',
                textAlign: 'center',
              }}
            >
              {title}
            </h1>

            {/* Subtitle */}
            {subtitle && (
              <p
                style={{
                  fontSize: '24px',
                  color: COLORS.cream,
                  lineHeight: 1.4,
                  marginBottom: author || date ? '30px' : '0',
                  textAlign: 'center',
                  opacity: 0.9,
                }}
              >
                {subtitle}
              </p>
            )}

            {/* Metadata for blog posts/events */}
            {(author || date) && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '20px',
                  color: COLORS.copper,
                  fontSize: '18px',
                }}
              >
                {author && (
                  <span>By {author}</span>
                )}
                {author && date && (
                  <span style={{ opacity: 0.6 }}>•</span>
                )}
                {date && (
                  <span>{date}</span>
                )}
              </div>
            )}

            {/* Type-specific badges */}
            {type !== 'default' && (
              <div
                style={{
                  position: 'absolute',
                  top: '40px',
                  right: '40px',
                  background: COLORS.copper,
                  color: COLORS.white,
                  padding: '12px 24px',
                  borderRadius: '25px',
                  fontSize: '16px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                {type === 'program' && '🏕️ Program'}
                {type === 'blog' && '📝 Blog'}
                {type === 'event' && '🎉 Event'}
              </div>
            )}
          </div>

          {/* Bottom branding */}
          <div
            style={{
              position: 'absolute',
              bottom: '40px',
              left: '60px',
              right: '60px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              color: COLORS.cream,
              fontSize: '16px',
              opacity: 0.8,
            }}
          >
            <span>cedarridge.com</span>
            <span>Connecting Youth with Nature</span>
          </div>
        </div>
      ),
      {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        fonts: [
          {
            name: 'Inter',
            data: interRegular,
            weight: 400,
            style: 'normal',
          },
          {
            name: 'Inter',
            data: interSemiBold,
            weight: 600,
            style: 'normal',
          },
        ],
      }
    );
  } catch (error) {
    console.error('OG image generation error:', error);
    
    // Fallback to simple text-based image
    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: COLORS.forest,
            color: COLORS.white,
            fontSize: '64px',
            fontWeight: 600,
            textAlign: 'center',
            fontFamily: 'system-ui',
          }}
        >
          <div>Cedar Ridge</div>
          <div style={{ fontSize: '24px', marginTop: '20px', color: COLORS.copper }}>
            20 Years of Outdoor Education Excellence
          </div>
        </div>
      ),
      {
        width: OG_WIDTH,
        height: OG_HEIGHT,
      }
    );
  }
}

/**
 * Generate OG image URL with parameters
 */
export function generateOGImageURL(params: {
  title?: string;
  subtitle?: string;
  type?: 'default' | 'program' | 'blog' | 'event';
  image?: string;
  author?: string;
  date?: string;
}): string {
  const baseURL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cedarridge.com';
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value) {
      searchParams.set(key, value);
    }
  });

  return `${baseURL}/api/og?${searchParams.toString()}`;
}

/**
 * Predefined OG images for common pages
 */
export const OG_IMAGES = {
  home: () => generateOGImageURL({
    title: 'Cedar Ridge',
    subtitle: 'Celebrating 20 Years of Outdoor Education Excellence',
    type: 'default'
  }),
  
  about: () => generateOGImageURL({
    title: 'About Cedar Ridge',
    subtitle: 'Our Story, Mission & 20-Year Journey',
    type: 'default'
  }),
  
  programs: () => generateOGImageURL({
    title: 'Outdoor Education Programs',
    subtitle: 'Summer Camps, Retreats & Leadership Training',
    type: 'program'
  }),
  
  contact: () => generateOGImageURL({
    title: 'Contact Cedar Ridge',
    subtitle: 'Get in Touch - We\'re Here to Help',
    type: 'default'
  }),
  
  anniversary: () => generateOGImageURL({
    title: '20th Anniversary Celebration',
    subtitle: 'Two Decades of Connecting Youth with Nature',
    type: 'event'
  }),
  
  gallery: () => generateOGImageURL({
    title: 'Photo Gallery',
    subtitle: 'See Cedar Ridge in Action',
    type: 'default'
  })
};

/**
 * Generate OG image for dynamic content
 */
export function generateDynamicOGImage(content: {
  title: string;
  subtitle?: string;
  type: 'program' | 'blog' | 'event';
  author?: string;
  date?: string;
  image?: string;
}): string {
  return generateOGImageURL(content);
}
