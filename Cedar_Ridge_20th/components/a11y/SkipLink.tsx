/**
 * Skip link component for keyboard navigation
 * Allows users to bypass navigation and jump to main content
 */
import { ReactNode } from 'react';

interface SkipLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function SkipLink({ href, children, className = '' }: SkipLinkProps) {
  return (
    <a
      href={href}
      className={`skip-link ${className}`}
      onClick={(e) => {
        // Smooth scroll to target and focus it
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          // Focus the target element for screen readers
          (target as HTMLElement).focus();
        }
      }}
    >
      {children}
    </a>
  );
}

/**
 * Skip links container for multiple navigation options
 */
interface SkipLinksProps {
  links: Array<{
    href: string;
    label: string;
  }>;
  className?: string;
}

export function SkipLinks({ links, className = '' }: SkipLinksProps) {
  return (
    <nav 
      aria-label="Skip navigation links" 
      className={`skip-links-container ${className}`}
    >
      {links.map((link) => (
        <SkipLink key={link.href} href={link.href}>
          {link.label}
        </SkipLink>
      ))}
    </nav>
  );
}
