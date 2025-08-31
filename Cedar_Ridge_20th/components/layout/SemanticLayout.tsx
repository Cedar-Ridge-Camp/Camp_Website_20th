/**
 * Semantic HTML layout structure for Cedar Ridge
 * Implements proper heading hierarchy and landmark roles for accessibility and SEO
 */

import { ReactNode } from 'react';

interface SemanticLayoutProps {
  children: ReactNode;
  pageType?: 'home' | 'about' | 'programs' | 'contact' | 'blog' | 'generic';
  className?: string;
}

/**
 * Main semantic layout wrapper
 */
export function SemanticLayout({ 
  children, 
  pageType = 'generic',
  className = '' 
}: SemanticLayoutProps) {
  return (
    <div className={`min-h-screen flex flex-col ${className}`}>
      <SkipToContentLink />
      <Header pageType={pageType} />
      <Main pageType={pageType}>
        {children}
      </Main>
      <Footer />
    </div>
  );
}

/**
 * Skip to content link for accessibility
 */
function SkipToContentLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 
                 bg-cr-forest text-white px-4 py-2 rounded-md z-50 
                 focus:outline-none focus:ring-2 focus:ring-cr-copper"
    >
      Skip to main content
    </a>
  );
}

/**
 * Semantic header with proper navigation structure
 */
function Header({ pageType }: { pageType: string }) {
  return (
    <header 
      role="banner" 
      className="bg-white border-b border-cr-forest-6 sticky top-0 z-40"
      aria-label="Site header"
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo and site identity */}
          <div className="flex items-center">
            <a 
              href="/" 
              className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
              aria-label="Cedar Ridge - Return to homepage"
            >
              <img 
                src="/images/logo.svg" 
                alt="Cedar Ridge Logo" 
                width={40} 
                height={40}
                className="w-10 h-10"
              />
              <div>
                <h1 className="text-xl font-bold text-cr-forest">
                  Cedar Ridge
                </h1>
                <p className="text-xs text-cr-forest-7 -mt-1">
                  20 Years of Excellence
                </p>
              </div>
            </a>
          </div>

          {/* Primary navigation */}
          <nav 
            role="navigation" 
            aria-label="Primary navigation"
            className="hidden md:block"
          >
            <ul className="flex space-x-8">
              <li>
                <a 
                  href="/about" 
                  className={`text-cr-forest hover:text-cr-copper transition-colors duration-200 
                            ${pageType === 'about' ? 'font-semibold border-b-2 border-cr-copper' : ''}`}
                  aria-current={pageType === 'about' ? 'page' : undefined}
                >
                  About
                </a>
              </li>
              <li>
                <a 
                  href="/programs" 
                  className={`text-cr-forest hover:text-cr-copper transition-colors duration-200
                            ${pageType === 'programs' ? 'font-semibold border-b-2 border-cr-copper' : ''}`}
                  aria-current={pageType === 'programs' ? 'page' : undefined}
                >
                  Programs
                </a>
              </li>
              <li>
                <a 
                  href="/gallery" 
                  className="text-cr-forest hover:text-cr-copper transition-colors duration-200"
                >
                  Gallery
                </a>
              </li>
              <li>
                <a 
                  href="/20th-anniversary" 
                  className="text-cr-copper font-semibold hover:text-cr-copper-dark transition-colors duration-200"
                  aria-label="20th Anniversary Celebration"
                >
                  20th Anniversary
                </a>
              </li>
              <li>
                <a 
                  href="/contact" 
                  className={`text-cr-forest hover:text-cr-copper transition-colors duration-200
                            ${pageType === 'contact' ? 'font-semibold border-b-2 border-cr-copper' : ''}`}
                  aria-current={pageType === 'contact' ? 'page' : undefined}
                >
                  Contact
                </a>
              </li>
            </ul>
          </nav>

          {/* Mobile menu button */}
          <button 
            className="md:hidden p-2 rounded-md text-cr-forest hover:bg-cr-forest-2 transition-colors"
            aria-label="Open mobile menu"
            aria-expanded="false"
            aria-controls="mobile-menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Mobile navigation (hidden by default) */}
        <nav 
          id="mobile-menu"
          className="md:hidden border-t border-cr-forest-6 py-4"
          aria-label="Mobile navigation"
          hidden
        >
          <ul className="space-y-2">
            <li>
              <a href="/about" className="block py-2 text-cr-forest hover:text-cr-copper">
                About
              </a>
            </li>
            <li>
              <a href="/programs" className="block py-2 text-cr-forest hover:text-cr-copper">
                Programs
              </a>
            </li>
            <li>
              <a href="/gallery" className="block py-2 text-cr-forest hover:text-cr-copper">
                Gallery
              </a>
            </li>
            <li>
              <a href="/20th-anniversary" className="block py-2 text-cr-copper font-semibold">
                20th Anniversary
              </a>
            </li>
            <li>
              <a href="/contact" className="block py-2 text-cr-forest hover:text-cr-copper">
                Contact
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

/**
 * Semantic main content area
 */
function Main({ 
  children, 
  pageType 
}: { 
  children: ReactNode; 
  pageType: string; 
}) {
  return (
    <main 
      id="main-content"
      role="main"
      className="flex-1"
      aria-label={`${pageType} page content`}
    >
      {children}
    </main>
  );
}

/**
 * Semantic footer with proper content structure
 */
function Footer() {
  return (
    <footer 
      role="contentinfo" 
      className="bg-cr-forest text-white"
      aria-label="Site footer"
    >
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* About section */}
          <section aria-labelledby="footer-about">
            <h2 id="footer-about" className="text-lg font-semibold mb-4">
              Cedar Ridge
            </h2>
            <p className="text-cr-forest-2 text-sm leading-relaxed mb-4">
              Celebrating 20 years of connecting youth with nature through 
              transformative outdoor education experiences.
            </p>
            <address className="text-cr-forest-2 text-sm not-italic">
              123 Cedar Ridge Road<br />
              Mountain View, State 12345
            </address>
          </section>

          {/* Quick links */}
          <section aria-labelledby="footer-links">
            <h2 id="footer-links" className="text-lg font-semibold mb-4">
              Quick Links
            </h2>
            <nav aria-label="Footer navigation">
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="/about" className="text-cr-forest-2 hover:text-white transition-colors">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="/programs" className="text-cr-forest-2 hover:text-white transition-colors">
                    Our Programs
                  </a>
                </li>
                <li>
                  <a href="/gallery" className="text-cr-forest-2 hover:text-white transition-colors">
                    Photo Gallery
                  </a>
                </li>
                <li>
                  <a href="/20th-anniversary" className="text-cr-copper hover:text-cr-copper-light transition-colors">
                    20th Anniversary
                  </a>
                </li>
                <li>
                  <a href="/contact" className="text-cr-forest-2 hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </nav>
          </section>

          {/* Contact info */}
          <section aria-labelledby="footer-contact">
            <h2 id="footer-contact" className="text-lg font-semibold mb-4">
              Contact Info
            </h2>
            <ul className="space-y-2 text-sm text-cr-forest-2">
              <li>
                <strong>Phone:</strong>
                <a 
                  href="tel:+15551234567" 
                  className="ml-2 hover:text-white transition-colors"
                  aria-label="Call Cedar Ridge at 555-123-4567"
                >
                  (555) 123-4567
                </a>
              </li>
              <li>
                <strong>Email:</strong>
                <a 
                  href="mailto:info@cedarridge.com" 
                  className="ml-2 hover:text-white transition-colors"
                  aria-label="Email Cedar Ridge"
                >
                  info@cedarridge.com
                </a>
              </li>
              <li>
                <strong>Emergency:</strong>
                <a 
                  href="tel:+15559114357" 
                  className="ml-2 hover:text-white transition-colors"
                  aria-label="Emergency contact at 555-911-HELP"
                >
                  (555) 911-HELP
                </a>
              </li>
            </ul>
          </section>

          {/* Social media */}
          <section aria-labelledby="footer-social">
            <h2 id="footer-social" className="text-lg font-semibold mb-4">
              Follow Us
            </h2>
            <div className="flex space-x-4 mb-4">
              <a 
                href="https://www.facebook.com/cedarridgeoutdoor" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-cr-forest-2 hover:text-white transition-colors"
                aria-label="Follow Cedar Ridge on Facebook (opens in new tab)"
              >
                <span className="sr-only">Facebook</span>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a 
                href="https://www.instagram.com/cedarridgecamp" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-cr-forest-2 hover:text-white transition-colors"
                aria-label="Follow Cedar Ridge on Instagram (opens in new tab)"
              >
                <span className="sr-only">Instagram</span>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.621 5.367 11.988 11.988 11.988s11.987-5.367 11.987-11.988C24.004 5.367 18.637.001 12.017.001zM8.449 16.988c-2.451 0-4.44-1.989-4.44-4.44s1.989-4.44 4.44-4.44c2.451 0 4.44 1.989 4.44 4.44s-1.989 4.44-4.44 4.44z"/>
                </svg>
              </a>
              <a 
                href="https://www.youtube.com/cedarridgeoutdoor" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-cr-forest-2 hover:text-white transition-colors"
                aria-label="Subscribe to Cedar Ridge on YouTube (opens in new tab)"
              >
                <span className="sr-only">YouTube</span>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
            </div>
            <p className="text-xs text-cr-forest-2">
              Share your Cedar Ridge adventures with 
              <span className="font-semibold"> #CedarRidge20Years</span>
            </p>
          </section>
        </div>

        {/* Bottom footer */}
        <div className="border-t border-cr-forest-6 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-cr-forest-2 mb-4 md:mb-0">
            © 2024 Cedar Ridge. All rights reserved. Celebrating 20 years of outdoor education excellence.
          </p>
          <nav aria-label="Legal links">
            <ul className="flex space-x-6 text-sm">
              <li>
                <a href="/privacy" className="text-cr-forest-2 hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="text-cr-forest-2 hover:text-white transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="/accessibility" className="text-cr-forest-2 hover:text-white transition-colors">
                  Accessibility
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
