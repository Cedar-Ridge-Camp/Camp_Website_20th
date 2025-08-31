/**
 * Semantic layout structure with proper landmark roles
 * Ensures logical navigation for screen readers and keyboard users
 */
import { ReactNode } from 'react';
import { SkipLink } from '../a11y/SkipLink';
import { FocusManager } from '../a11y/FocusManager';

interface LayoutProps {
  children: ReactNode;
  className?: string;
}

/**
 * Main page layout with semantic structure
 * Includes skip links and proper landmark roles
 */
export function PageLayout({ children, className = '' }: LayoutProps) {
  return (
    <div className={`min-h-screen flex flex-col ${className}`}>
      {/* Skip Navigation Links */}
      <SkipLink href="#main-content">Skip to main content</SkipLink>
      <SkipLink href="#main-navigation">Skip to navigation</SkipLink>
      <SkipLink href="#footer">Skip to footer</SkipLink>
      
      {/* Focus Management */}
      <FocusManager />
      
      {/* Page Header */}
      <Header />
      
      {/* Main Content Area */}
      <main 
        id="main-content" 
        role="main"
        className="flex-1 focus:outline-none"
        tabIndex={-1}
      >
        {children}
      </main>
      
      {/* Page Footer */}
      <Footer />
    </div>
  );
}

/**
 * Site header with navigation
 */
function Header() {
  return (
    <header role="banner" className="bg-white border-b border-cr-forest-6">
      <div className="container mx-auto px-4">
        {/* Site branding */}
        <div className="flex items-center justify-between py-4">
          <SiteLogo />
          
          {/* Main navigation */}
          <nav 
            id="main-navigation"
            role="navigation" 
            aria-label="Main navigation"
            className="hidden md:block"
          >
            <NavigationMenu />
          </nav>
          
          {/* Mobile menu button */}
          <MobileMenuButton />
        </div>
        
        {/* Mobile navigation */}
        <MobileNavigation />
      </div>
    </header>
  );
}

/**
 * Site logo with proper heading hierarchy
 */
function SiteLogo() {
  return (
    <div className="flex items-center">
      <h1 className="sr-only">Cedar Ridge 20th Anniversary</h1>
      <a 
        href="/"
        className="flex items-center space-x-3 focus:outline-none focus:ring-2 focus:ring-cr-copper rounded-md p-2"
        aria-label="Cedar Ridge homepage"
      >
        <img 
          src="/logo.svg" 
          alt="Cedar Ridge logo"
          width={40}
          height={40}
          className="w-10 h-10"
        />
        <span className="text-xl font-bold text-cr-forest">
          Cedar Ridge
        </span>
      </a>
    </div>
  );
}

/**
 * Main navigation menu with proper ARIA attributes
 */
function NavigationMenu() {
  const navigationItems = [
    { href: '/about', label: 'About Us' },
    { href: '/programs', label: 'Programs' },
    { href: '/gallery', label: 'Gallery' },
    { href: '/contact', label: 'Contact' }
  ];

  return (
    <ul className="flex space-x-8" role="menubar">
      {navigationItems.map((item) => (
        <li key={item.href} role="none">
          <a
            href={item.href}
            role="menuitem"
            className="text-cr-forest hover:text-cr-copper transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-cr-copper rounded px-2 py-1"
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Mobile menu button with proper ARIA attributes
 */
function MobileMenuButton() {
  return (
    <button
      type="button"
      className="md:hidden p-2 text-cr-forest hover:text-cr-copper focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
      aria-expanded="false"
      aria-controls="mobile-menu"
      aria-label="Toggle main menu"
    >
      <span className="sr-only">Open main menu</span>
      {/* Hamburger icon */}
      <svg 
        className="w-6 h-6" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M4 6h16M4 12h16M4 18h16" 
        />
      </svg>
    </button>
  );
}

/**
 * Mobile navigation with proper focus management
 */
function MobileNavigation() {
  return (
    <nav
      id="mobile-menu"
      className="md:hidden pb-4"
      aria-label="Mobile navigation"
      hidden
    >
      <ul className="space-y-2">
        <li>
          <a
            href="/about"
            className="block px-3 py-2 text-cr-forest hover:bg-cr-sand rounded-md focus:outline-none focus:ring-2 focus:ring-cr-copper"
          >
            About Us
          </a>
        </li>
        <li>
          <a
            href="/programs"
            className="block px-3 py-2 text-cr-forest hover:bg-cr-sand rounded-md focus:outline-none focus:ring-2 focus:ring-cr-copper"
          >
            Programs
          </a>
        </li>
        <li>
          <a
            href="/gallery"
            className="block px-3 py-2 text-cr-forest hover:bg-cr-sand rounded-md focus:outline-none focus:ring-2 focus:ring-cr-copper"
          >
            Gallery
          </a>
        </li>
        <li>
          <a
            href="/contact"
            className="block px-3 py-2 text-cr-forest hover:bg-cr-sand rounded-md focus:outline-none focus:ring-2 focus:ring-cr-copper"
          >
            Contact
          </a>
        </li>
      </ul>
    </nav>
  );
}

/**
 * Site footer with proper sectioning
 */
function Footer() {
  return (
    <footer role="contentinfo" className="bg-cr-forest text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Contact Information */}
          <section aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="text-lg font-semibold mb-4">
              Contact Us
            </h2>
            <address className="not-italic text-white/90 space-y-2">
              <div>123 Cedar Ridge Road</div>
              <div>Mountain View, State 12345</div>
              <div>
                <a 
                  href="tel:+15551234567"
                  className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                >
                  (555) 123-4567
                </a>
              </div>
              <div>
                <a 
                  href="mailto:info@cedarridge.com"
                  className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                >
                  info@cedarridge.com
                </a>
              </div>
            </address>
          </section>
          
          {/* Quick Links */}
          <section aria-labelledby="quick-links-heading">
            <h2 id="quick-links-heading" className="text-lg font-semibold mb-4">
              Quick Links
            </h2>
            <nav aria-label="Footer navigation">
              <ul className="space-y-2 text-white/90">
                <li>
                  <a 
                    href="/about"
                    className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a 
                    href="/programs"
                    className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                  >
                    Programs
                  </a>
                </li>
                <li>
                  <a 
                    href="/gallery"
                    className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                  >
                    Gallery
                  </a>
                </li>
              </ul>
            </nav>
          </section>
          
          {/* Social Media */}
          <section aria-labelledby="social-heading">
            <h2 id="social-heading" className="text-lg font-semibold mb-4">
              Follow Us
            </h2>
            <div className="flex space-x-4">
              <SocialLink href="https://facebook.com" platform="Facebook" />
              <SocialLink href="https://instagram.com" platform="Instagram" />
              <SocialLink href="https://youtube.com" platform="YouTube" />
            </div>
          </section>
          
          {/* Legal */}
          <section aria-labelledby="legal-heading">
            <h2 id="legal-heading" className="text-lg font-semibold mb-4">
              Legal
            </h2>
            <nav aria-label="Legal information">
              <ul className="space-y-2 text-white/90">
                <li>
                  <a 
                    href="/privacy"
                    className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a 
                    href="/terms"
                    className="hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded"
                  >
                    Terms of Service
                  </a>
                </li>
              </ul>
            </nav>
          </section>
        </div>
        
        {/* Copyright */}
        <div className="border-t border-white/20 mt-8 pt-8 text-center text-white/80">
          <p>&copy; 2024 Cedar Ridge. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

/**
 * Social media link with proper accessibility
 */
interface SocialLinkProps {
  href: string;
  platform: string;
}

function SocialLink({ href, platform }: SocialLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-white/90 hover:text-cr-copper transition-colors focus:outline-none focus:ring-2 focus:ring-cr-copper rounded p-1"
      aria-label={`Follow us on ${platform} (opens in new window)`}
    >
      <span className="sr-only">{platform}</span>
      {/* Social icon would go here */}
      <div className="w-6 h-6 bg-current rounded" aria-hidden="true" />
    </a>
  );
}
