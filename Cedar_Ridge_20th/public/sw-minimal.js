/**
 * Minimal Service Worker for Cedar Ridge PWA
 * Caches essential resources for offline contact functionality
 */

const CACHE_NAME = 'cedar-ridge-offline-v1';
const FORM_QUEUE_KEY = 'cedar-ridge-form-queue';

// Essential resources for offline functionality
const CRITICAL_CACHE = [
  // Core pages
  '/',
  '/contact',
  '/offline',
  
  // Essential assets
  '/fonts/inter-var.woff2',
  '/images/logo.svg',
  '/images/static-map.jpg',
  '/pdfs/directions.pdf',
  '/pdfs/emergency-contacts.pdf',
  
  // Manifest and icons
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

// Critical contact information for offline display
const OFFLINE_CONTACT_DATA = {
  name: 'Cedar Ridge',
  phone: '(555) 123-4567',
  emergency: '(555) 911-HELP',
  email: 'info@cedarridge.com',
  address: {
    street: '123 Cedar Ridge Road',
    city: 'Mountain View',
    state: 'State',
    zip: '12345'
  },
  hours: {
    office: 'Mon-Fri 8AM-5PM, Sat-Sun 9AM-4PM',
    emergency: '24/7 for registered campers'
  },
  directions: {
    gps: '123 Cedar Ridge Road, Mountain View, State 12345',
    landmarks: [
      'Turn left at the red barn on Highway 7',
      'Follow Cedar Ridge signs for 3km',
      'Entrance is past the general store'
    ]
  }
};

// Install event - cache critical resources
self.addEventListener('install', (event) => {
  console.log('🏕️ Cedar Ridge SW: Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('🏕️ Cedar Ridge SW: Caching critical resources');
        return cache.addAll(CRITICAL_CACHE);
      })
      .then(() => {
        console.log('🏕️ Cedar Ridge SW: Installation complete');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('🏕️ Cedar Ridge SW: Installation failed', error);
      })
  );
});

// Activate event - cleanup and take control
self.addEventListener('activate', (event) => {
  console.log('🏕️ Cedar Ridge SW: Activating...');
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('🏕️ Cedar Ridge SW: Deleting old cache', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      // Take control of all clients
      self.clients.claim()
    ]).then(() => {
      console.log('🏕️ Cedar Ridge SW: Activation complete');
    })
  );
});

// Fetch event - handle requests with offline fallbacks
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Handle form submissions
  if (request.method === 'POST' && url.pathname.includes('/api/contact')) {
    event.respondWith(handleFormSubmission(request));
    return;
  }
  
  // Handle navigation requests
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }
  
  // Handle static assets
  event.respondWith(handleStaticAssets(request));
});

/**
 * Handle form submissions with offline queueing
 */
async function handleFormSubmission(request) {
  try {
    // Try to submit form online first
    const response = await fetch(request.clone());
    
    if (response.ok) {
      console.log('🏕️ Cedar Ridge SW: Form submitted successfully');
      
      // Process any queued forms on successful submission
      processQueuedForms();
      
      return response;
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.log('🏕️ Cedar Ridge SW: Form submission failed, queueing...', error.message);
    
    // Queue the form for later submission
    const formData = await request.clone().json().catch(() => ({}));
    await queueFormSubmission(formData);
    
    // Return success response to user
    return new Response(JSON.stringify({
      success: true,
      message: 'You appear to be offline. Your message has been saved and will be sent when you reconnect to the internet.',
      queued: true,
      timestamp: new Date().toISOString()
    }), {
      status: 202,
      headers: {
        'Content-Type': 'application/json',
        'X-Offline-Queued': 'true'
      }
    });
  }
}

/**
 * Handle navigation requests with offline fallbacks
 */
async function handleNavigation(request) {
  try {
    // Try network first
    const response = await fetch(request);
    
    if (response.ok) {
      return response;
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.log('🏕️ Cedar Ridge SW: Navigation failed, serving cached version');
    
    // Try to serve from cache
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Fallback to contact page for any navigation request
    const contactPage = await cache.match('/contact');
    if (contactPage) {
      return contactPage;
    }
    
    // Ultimate fallback - offline contact page
    return generateOfflineContactPage();
  }
}

/**
 * Handle static assets with cache-first strategy
 */
async function handleStaticAssets(request) {
  // Cache first for static assets
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }
  
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      // Cache the response for future use
      cache.put(request.clone(), response.clone());
    }
    
    return response;
  } catch (error) {
    console.log('🏕️ Cedar Ridge SW: Asset not available offline:', request.url);
    
    // Return placeholder for missing assets
    if (request.destination === 'image') {
      return generatePlaceholderImage();
    }
    
    return new Response('Not available offline', { 
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

/**
 * Queue form submission in localStorage
 */
async function queueFormSubmission(formData) {
  try {
    // Get existing queue
    const queueData = await getFromStorage(FORM_QUEUE_KEY);
    const queue = queueData ? JSON.parse(queueData) : [];
    
    // Add new submission to queue
    queue.push({
      id: Date.now().toString(),
      data: formData,
      timestamp: new Date().toISOString(),
      retries: 0
    });
    
    // Save updated queue
    await setInStorage(FORM_QUEUE_KEY, JSON.stringify(queue));
    
    console.log('🏕️ Cedar Ridge SW: Form queued for later submission');
  } catch (error) {
    console.error('🏕️ Cedar Ridge SW: Failed to queue form:', error);
  }
}

/**
 * Process queued form submissions
 */
async function processQueuedForms() {
  try {
    const queueData = await getFromStorage(FORM_QUEUE_KEY);
    if (!queueData) return;
    
    const queue = JSON.parse(queueData);
    const remainingQueue = [];
    
    for (const item of queue) {
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(item.data)
        });
        
        if (response.ok) {
          console.log('🏕️ Cedar Ridge SW: Queued form submitted successfully');
          
          // Show notification if possible
          showNotification('Form Sent!', 'Your queued message has been successfully sent.');
        } else {
          // Increment retry count and keep in queue
          item.retries = (item.retries || 0) + 1;
          if (item.retries < 3) {
            remainingQueue.push(item);
          } else {
            console.log('🏕️ Cedar Ridge SW: Form failed after 3 retries');
          }
        }
      } catch (error) {
        // Keep in queue for retry
        item.retries = (item.retries || 0) + 1;
        if (item.retries < 3) {
          remainingQueue.push(item);
        }
      }
    }
    
    // Update queue with remaining items
    await setInStorage(FORM_QUEUE_KEY, JSON.stringify(remainingQueue));
  } catch (error) {
    console.error('🏕️ Cedar Ridge SW: Failed to process queue:', error);
  }
}

/**
 * Generate offline contact page
 */
function generateOfflineContactPage() {
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Contact Cedar Ridge - Offline</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: system-ui, -apple-system, sans-serif;
          line-height: 1.6;
          color: #2A4C28;
          background: #F7F7F5;
          padding: 20px;
        }
        .container {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          border-radius: 8px;
          padding: 30px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #B86F50;
        }
        .logo {
          font-size: 24px;
          font-weight: bold;
          color: #2A4C28;
          margin-bottom: 8px;
        }
        .tagline {
          color: #B86F50;
          font-size: 14px;
        }
        .offline-notice {
          background: #FEF3C7;
          border: 1px solid #F59E0B;
          border-radius: 6px;
          padding: 15px;
          margin-bottom: 25px;
          text-align: center;
          color: #92400E;
        }
        .contact-section {
          margin-bottom: 25px;
        }
        .contact-section h3 {
          color: #2A4C28;
          margin-bottom: 10px;
          font-size: 18px;
        }
        .contact-info {
          background: #F0F9FF;
          border-radius: 6px;
          padding: 15px;
          margin-bottom: 15px;
        }
        .contact-item {
          margin-bottom: 8px;
          display: flex;
          align-items: center;
        }
        .contact-item strong {
          min-width: 100px;
          color: #2A4C28;
        }
        .contact-item a {
          color: #B86F50;
          text-decoration: none;
        }
        .emergency {
          background: #FEE2E2;
          border: 1px solid #F87171;
          border-radius: 6px;
          padding: 15px;
          margin: 20px 0;
        }
        .emergency h4 {
          color: #DC2626;
          margin-bottom: 8px;
        }
        .directions {
          background: #F0FDF4;
          border-radius: 6px;
          padding: 15px;
        }
        .directions ul {
          margin-left: 20px;
          margin-top: 10px;
        }
        .directions li {
          margin-bottom: 5px;
        }
        .map-notice {
          text-align: center;
          margin: 20px 0;
          padding: 15px;
          background: #F3F4F6;
          border-radius: 6px;
          font-size: 14px;
          color: #6B7280;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">🏕️ Cedar Ridge</div>
          <div class="tagline">20 Years of Outdoor Education Excellence</div>
        </div>

        <div class="offline-notice">
          📡 You're currently offline, but you can still access our contact information below.
        </div>

        <div class="contact-section">
          <h3>📞 Contact Information</h3>
          <div class="contact-info">
            <div class="contact-item">
              <strong>Phone:</strong>
              <a href="tel:${OFFLINE_CONTACT_DATA.phone}">${OFFLINE_CONTACT_DATA.phone}</a>
            </div>
            <div class="contact-item">
              <strong>Email:</strong>
              <a href="mailto:${OFFLINE_CONTACT_DATA.email}">${OFFLINE_CONTACT_DATA.email}</a>
            </div>
            <div class="contact-item">
              <strong>Hours:</strong>
              ${OFFLINE_CONTACT_DATA.hours.office}
            </div>
          </div>
        </div>

        <div class="emergency">
          <h4>🚨 Emergency Contact</h4>
          <div class="contact-item">
            <strong>Emergency:</strong>
            <a href="tel:${OFFLINE_CONTACT_DATA.emergency}">${OFFLINE_CONTACT_DATA.emergency}</a>
          </div>
          <p style="margin-top: 8px; font-size: 14px;">
            ${OFFLINE_CONTACT_DATA.hours.emergency}
          </p>
        </div>

        <div class="contact-section">
          <h3>📍 Location & Directions</h3>
          <div class="contact-info">
            <div class="contact-item">
              <strong>Address:</strong>
              ${OFFLINE_CONTACT_DATA.address.street}, ${OFFLINE_CONTACT_DATA.address.city}, ${OFFLINE_CONTACT_DATA.address.state} ${OFFLINE_CONTACT_DATA.address.zip}
            </div>
            <div class="contact-item">
              <strong>GPS:</strong>
              ${OFFLINE_CONTACT_DATA.directions.gps}
            </div>
          </div>

          <div class="directions">
            <strong>Driving Directions:</strong>
            <ul>
              ${OFFLINE_CONTACT_DATA.directions.landmarks.map(landmark => `<li>${landmark}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="map-notice">
          📄 When you're back online, you can download our detailed directions PDF with maps and additional landmarks.
        </div>

        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">
          This information is available offline for your convenience.<br>
          Cedar Ridge © 2024 - Connecting Youth with Nature for 20 Years
        </div>
      </div>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { 'Content-Type': 'text/html' }
  });
}

/**
 * Generate placeholder image for missing images
 */
function generatePlaceholderImage() {
  const svg = `
    <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#F3F4F6"/>
      <text x="50%" y="45%" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#6B7280">
        🏕️ Cedar Ridge
      </text>
      <text x="50%" y="60%" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#9CA3AF">
        Image not available offline
      </text>
    </svg>
  `;
  
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml' }
  });
}

/**
 * Show notification to user
 */
function showNotification(title, body) {
  if ('Notification' in self && self.Notification && self.Notification.permission === 'granted') {
    self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-96.png',
      tag: 'cedar-ridge-offline'
    });
  }
}

/**
 * Storage helpers using IDB for reliability
 */
async function setInStorage(key, value) {
  try {
    // Try IndexedDB first
    const db = await openDB();
    const tx = db.transaction(['cache'], 'readwrite');
    await tx.objectStore('cache').put({ key, value, timestamp: Date.now() });
  } catch (error) {
    console.warn('🏕️ Cedar Ridge SW: IDB not available, using clients');
    // Fallback: broadcast to clients to store in localStorage
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'STORE_DATA',
        key,
        value
      });
    });
  }
}

async function getFromStorage(key) {
  try {
    // Try IndexedDB first
    const db = await openDB();
    const tx = db.transaction(['cache'], 'readonly');
    const result = await tx.objectStore('cache').get(key);
    return result ? result.value : null;
  } catch (error) {
    console.warn('🏕️ Cedar Ridge SW: IDB not available');
    return null;
  }
}

/**
 * Simple IndexedDB setup
 */
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('CedarRidgeOffline', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('cache')) {
        db.createObjectStore('cache', { keyPath: 'key' });
      }
    };
  });
}

// Listen for online events to process queued forms
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'ONLINE') {
    console.log('🏕️ Cedar Ridge SW: Back online, processing queue...');
    processQueuedForms();
  }
});

console.log('🏕️ Cedar Ridge SW: Service Worker loaded');
