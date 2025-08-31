/**
 * Root layout for Cedar Ridge 20th Anniversary website
 * Includes PWA setup, analytics, and offline functionality
 */

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';
import { SemanticLayout } from '@/components/layout/SemanticLayout';
import { PAGE_METADATA } from '@/lib/seo/meta-tags';
import { generateOrganizationSchema } from '@/lib/seo/structured-data';
import './globals.css';

// Load Inter font with variable weight support
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial']
});

// Default metadata
export const metadata: Metadata = {
  ...PAGE_METADATA.home(),
  
  // PWA configuration
  manifest: '/manifest.json',
  
  // Additional meta tags
  other: {
    ...PAGE_METADATA.home().other,
    
    // PWA meta tags
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'apple-mobile-web-app-title': 'Cedar Ridge',
    
    // Offline functionality
    'msapplication-tap-highlight': 'no',
    'format-detection': 'telephone=yes',
    
    // Performance hints
    'dns-prefetch': 'true',
    'preconnect': 'true'
  },
  
  // Apple-specific icons
  icons: {
    icon: [
      { url: '/icons/icon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/icons/apple-touch-icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/apple-touch-icon-120x120.png', sizes: '120x120', type: 'image/png' }
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/icons/safari-pinned-tab.svg',
        color: '#2A4C28'
      }
    ]
  }
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        {/* Preload critical resources for offline functionality */}
        <link 
          rel="preload" 
          href="/fonts/inter-var.woff2" 
          as="font" 
          type="font/woff2" 
          crossOrigin="anonymous" 
        />
        <link 
          rel="preload" 
          href="/images/logo.svg" 
          as="image" 
        />
        <link 
          rel="preload" 
          href="/images/static-map.jpg" 
          as="image" 
        />
        
        {/* PWA theme color for status bar */}
        <meta name="theme-color" content="#2A4C28" />
        <meta name="msapplication-TileColor" content="#2A4C28" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        {/* Offline cache instructions */}
        <meta name="offline-cache" content="critical-resources" />
        
        {/* Organization structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateOrganizationSchema())
          }}
        />
        
        {/* Service Worker registration script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw-minimal.js', { scope: '/' })
                    .then(function(registration) {
                      console.log('🏕️ Cedar Ridge SW registered:', registration.scope);
                      
                      // Check for updates
                      registration.addEventListener('updatefound', function() {
                        console.log('🏕️ Cedar Ridge SW update found');
                      });
                    })
                    .catch(function(error) {
                      console.log('🏕️ Cedar Ridge SW registration failed:', error);
                    });
                });
                
                // Handle offline/online events
                window.addEventListener('online', function() {
                  console.log('🏕️ Cedar Ridge: Back online');
                  if (navigator.serviceWorker.controller) {
                    navigator.serviceWorker.controller.postMessage({ type: 'ONLINE' });
                  }
                });
                
                window.addEventListener('offline', function() {
                  console.log('🏕️ Cedar Ridge: Gone offline');
                });
              }
            `
          }}
        />
      </head>
      
      <body className={`${inter.className} font-sans antialiased`}>
        <AnalyticsProvider enableInDevelopment={false}>
          <SemanticLayout>
            {children}
          </SemanticLayout>
        </AnalyticsProvider>
        
        {/* PWA install prompt (hidden by default) */}
        <div id="pwa-install-prompt" style={{ display: 'none' }}>
          <div className="fixed bottom-4 left-4 right-4 bg-cr-forest text-white p-4 rounded-lg shadow-lg z-50 max-w-sm mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm">Install Cedar Ridge</h3>
                <p className="text-xs text-cr-forest-2 mt-1">
                  Get offline access to contact info and maps
                </p>
              </div>
              <div className="flex gap-2">
                <button 
                  id="pwa-install-dismiss"
                  className="text-cr-forest-2 hover:text-white text-xs px-2 py-1"
                >
                  Later
                </button>
                <button 
                  id="pwa-install-accept"
                  className="bg-cr-copper text-white text-xs px-3 py-1 rounded"
                >
                  Install
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* PWA install script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              let deferredPrompt;
              
              window.addEventListener('beforeinstallprompt', function(e) {
                e.preventDefault();
                deferredPrompt = e;
                
                // Show custom install prompt after a delay
                setTimeout(function() {
                  const prompt = document.getElementById('pwa-install-prompt');
                  if (prompt) {
                    prompt.style.display = 'block';
                  }
                }, 3000);
              });
              
              // Handle install prompt buttons
              document.addEventListener('click', function(e) {
                if (e.target.id === 'pwa-install-accept' && deferredPrompt) {
                  deferredPrompt.prompt();
                  deferredPrompt.userChoice.then(function(choiceResult) {
                    if (choiceResult.outcome === 'accepted') {
                      console.log('🏕️ Cedar Ridge PWA installed');
                    }
                    deferredPrompt = null;
                    document.getElementById('pwa-install-prompt').style.display = 'none';
                  });
                } else if (e.target.id === 'pwa-install-dismiss') {
                  document.getElementById('pwa-install-prompt').style.display = 'none';
                  deferredPrompt = null;
                }
              });
              
              // Handle successful installation
              window.addEventListener('appinstalled', function() {
                console.log('🏕️ Cedar Ridge PWA installed successfully');
                document.getElementById('pwa-install-prompt').style.display = 'none';
              });
            `
          }}
        />
      </body>
    </html>
  );
}