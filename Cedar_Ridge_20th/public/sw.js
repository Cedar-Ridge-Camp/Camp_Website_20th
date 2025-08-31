/**
 * Service Worker for Cedar Ridge 20th Anniversary
 * Provides offline functionality and form queue management
 */

// Cache configuration
const CACHE_NAME = 'cedar-ridge-v1.0.0';
const STATIC_CACHE = 'cedar-ridge-static-v1';
const DYNAMIC_CACHE = 'cedar-ridge-dynamic-v1';

// Critical resources that must be available offline
const CRITICAL_RESOURCES = [
  '/',
  '/contact',
  '/directions',
  '/offline',
  '/manifest.json',
  // Essential styles and scripts
  '/_next/static/css/app.css',
  // Fonts
  '/fonts/inter-var.woff2',
  // Critical images
  '/images/logo.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  // Static maps and PDFs for directions
  '/images/static-map.jpg',
  '/pdfs/directions.pdf',
  '/pdfs/emergency-contacts.pdf'
];

// Resources to cache on first visit
const CACHE_ON_INSTALL = [
  '/',
  '/offline',
  '/manifest.json',
  '/icons/icon-192.png'
];

// Critical offline data
const OFFLINE_DATA = {
  contact: {
    name: 'Cedar Ridge',
    phone: '(555) 123-4567',
    emergency: '(555) 911-HELP',
    email: 'info@cedarridge.com',
    address: {
      street: '123 Cedar Ridge Road',
      city: 'Mountain View',
      state: 'State',
      zip: '12345',
      coordinates: { lat: 45.4215, lng: -75.6972 }
    }
  },
  directions: {
    gps: '123 Cedar Ridge Road, Mountain View, State 12345',
    landmarks: [
      'Turn left at the red barn on Highway 7',
      'Follow Cedar Ridge signs for 3km',
      'Entrance is past the general store',
      'Look for the wooden camp sign'
    ],
    drivingTime: {
      'downtown': '45 minutes',
      'airport': '1 hour 15 minutes',
      'nearest_hospital': '20 minutes'
    },
    emergencyServices: {
      police: '911',
      fire: '911',
      medical: '911',
      local_hospital: '(555) 456-7890'
    }
  },
  hours: {
    summer: 'Daily 8:00 AM - 6:00 PM',
    winter: 'Monday-Friday 9:00 AM - 5:00 PM',
    emergency: '24/7 for registered campers'
  }
};

// Install event - cache critical resources
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    Promise.all([
      // Cache critical resources
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('Caching critical resources...');
        return cache.addAll(CACHE_ON_INSTALL);
      }),
      // Store offline data
      caches.open('offline-data').then((cache) => {
        return cache.put('/api/offline-data', new Response(JSON.stringify(OFFLINE_DATA), {
          headers: { 'Content-Type': 'application/json' }
        }));
      })
    ]).then(() => {
      console.log('Service Worker installed successfully');
      return self.skipWaiting();
    }).catch((error) => {
      console.error('Service Worker installation failed:', error);
    })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Delete old caches
          if (cacheName !== STATIC_CACHE && 
              cacheName !== DYNAMIC_CACHE && 
              cacheName !== 'offline-data') {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker activated');
      return self.clients.claim();
    })
  );
});

// Fetch event - handle all network requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Handle form submissions specially
  if (request.method === 'POST' && url.pathname.includes('/api/contact')) {
    event.respondWith(handleFormSubmission(request));
    return;
  }
  
  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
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

// Handle form submissions with offline queue
async function handleFormSubmission(request) {
  const requestClone = request.clone();
  
  try {
    // Try to submit immediately
    const response = await fetch(request);
    
    if (response.ok) {
      console.log('Form submitted successfully');
      return response;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.log('Form submission failed, queuing for later:', error.message);
    
    // Parse form data
    try {
      const formData = await requestClone.json();
      await queueFormSubmission(formData, request.url);
      
      // Return success response to user
      return new Response(JSON.stringify({
        success: true,
        message: 'Your message has been queued and will be sent when connection is restored.',
        queued: true,
        timestamp: new Date().toISOString()
      }), {
        status: 202,
        headers: { 
          'Content-Type': 'application/json',
          'X-Queued': 'true'
        }
      });
    } catch (parseError) {
      console.error('Failed to parse form data:', parseError);
      return new Response(JSON.stringify({
        success: false,
        error: 'Unable to process form submission'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
}

// Handle API requests with offline fallbacks
async function handleApiRequest(request) {
  const url = new URL(request.url);
  
  // Special handling for offline data
  if (url.pathname === '/api/offline-data') {
    const cache = await caches.open('offline-data');
    const cached = await cache.match('/api/offline-data');
    if (cached) {
      return cached;
    }
  }
  
  try {
    // Try network first
    const response = await fetch(request);
    
    // Cache successful GET responses
    if (request.method === 'GET' && response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    // Try cache for GET requests
    if (request.method === 'GET') {
      const cache = await caches.open(DYNAMIC_CACHE);
      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }
    }
    
    // Return offline API response
    return new Response(JSON.stringify({
      error: 'Service temporarily unavailable',
      offline: true,
      message: 'Please check your connection and try again'
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Handle navigation requests with offline fallback
async function handleNavigation(request) {
  try {
    // Try network first
    const response = await fetch(request);
    
    if (response.ok) {
      // Cache successful navigation responses
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
      return response;
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.log('Navigation failed, trying cache:', error.message);
    
    // Try cache
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    
    // Check for specific offline pages
    const url = new URL(request.url);
    if (url.pathname === '/contact' || url.pathname === '/directions') {
      const offlinePage = await cache.match(url.pathname);
      if (offlinePage) {
        return offlinePage;
      }
    }
    
    // Fallback to offline page
    const offlinePage = await cache.match('/offline');
    if (offlinePage) {
      return offlinePage;
    }
    
    // Last resort - basic offline response
    return new Response(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Offline - Cedar Ridge</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: system-ui, sans-serif; padding: 20px; text-align: center; }
          .contact { background: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 8px; }
        </style>
      </head>
      <body>
        <h1>You're Offline</h1>
        <p>It looks like you're not connected to the internet. Here's our essential contact information:</p>
        
        <div class="contact">
          <h2>Cedar Ridge Contact</h2>
          <p><strong>Phone:</strong> ${OFFLINE_DATA.contact.phone}</p>
          <p><strong>Emergency:</strong> ${OFFLINE_DATA.contact.emergency}</p>
          <p><strong>Email:</strong> ${OFFLINE_DATA.contact.email}</p>
          <p><strong>Address:</strong><br>
            ${OFFLINE_DATA.contact.address.street}<br>
            ${OFFLINE_DATA.contact.address.city}, ${OFFLINE_DATA.contact.address.state} ${OFFLINE_DATA.contact.address.zip}
          </p>
        </div>
        
        <div class="contact">
          <h2>Directions</h2>
          <p><strong>GPS:</strong> ${OFFLINE_DATA.directions.gps}</p>
          <ul style="text-align: left; display: inline-block;">
            ${OFFLINE_DATA.directions.landmarks.map(landmark => `<li>${landmark}</li>`).join('')}
          </ul>
        </div>
        
        <p><small>This page is available offline. Please check your connection and try again.</small></p>
      </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

// Handle static assets with cache-first strategy
async function handleStaticAssets(request) {
  // Cache first for static assets
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }
  
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      // Cache static assets
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.log('Failed to fetch static asset:', request.url);
    
    // Return placeholder for images
    if (request.destination === 'image') {
      return new Response(`
        <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="#f0f0f0"/>
          <text x="50%" y="50%" text-anchor="middle" dy=".3em" font-family="system-ui, sans-serif" fill="#666">
            Image unavailable offline
          </text>
        </svg>
      `, {
        headers: { 'Content-Type': 'image/svg+xml' }
      });
    }
    
    // Generic offline response for other assets
    return new Response('Resource unavailable offline', { status: 503 });
  }
}

// Queue form submissions for later
async function queueFormSubmission(formData, url) {
  try {
    const db = await openFormQueueDB();
    const transaction = db.transaction(['submissions'], 'readwrite');
    const store = transaction.objectStore('submissions');
    
    await store.add({
      data: formData,
      url: url,
      timestamp: Date.now(),
      retries: 0,
      status: 'pending'
    });
    
    console.log('Form submission queued successfully');
    
    // Try to register background sync
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      self.registration.sync.register('form-submission');
    }
  } catch (error) {
    console.error('Failed to queue form submission:', error);
  }
}

// Background sync event
self.addEventListener('sync', (event) => {
  if (event.tag === 'form-submission') {
    event.waitUntil(processQueuedSubmissions());
  }
});

// Process queued form submissions
async function processQueuedSubmissions() {
  try {
    const db = await openFormQueueDB();
    const transaction = db.transaction(['submissions'], 'readwrite');
    const store = transaction.objectStore('submissions');
    const submissions = await store.getAll();
    
    console.log(`Processing ${submissions.length} queued submissions...`);
    
    for (const submission of submissions) {
      try {
        const response = await fetch(submission.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submission.data)
        });
        
        if (response.ok) {
          // Success - remove from queue
          await store.delete(submission.id);
          console.log('Queued submission sent successfully');
          
          // Notify user if possible
          showNotification('Form Submitted', 'Your queued form has been sent successfully.');
        } else {
          // Update retry count
          submission.retries = (submission.retries || 0) + 1;
          
          if (submission.retries >= 3) {
            // Max retries reached - remove and notify
            await store.delete(submission.id);
            showNotification('Form Failed', 'Unable to send form after multiple attempts. Please contact us directly.');
          } else {
            // Update retry count
            await store.put(submission);
          }
        }
      } catch (error) {
        console.error('Failed to process queued submission:', error);
        
        // Update retry count
        submission.retries = (submission.retries || 0) + 1;
        if (submission.retries >= 3) {
          await store.delete(submission.id);
        } else {
          await store.put(submission);
        }
      }
    }
  } catch (error) {
    console.error('Failed to process submission queue:', error);
  }
}

// IndexedDB helpers
function openFormQueueDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('CedarRidgeFormQueue', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('submissions')) {
        const store = db.createObjectStore('submissions', { keyPath: 'id', autoIncrement: true });
        store.createIndex('timestamp', 'timestamp');
        store.createIndex('status', 'status');
      }
    };
  });
}

// Show notifications to user
function showNotification(title, body) {
  if ('Notification' in self && self.Notification.permission === 'granted') {
    self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-96.png',
      tag: 'cedar-ridge-notification'
    });
  }
}

// Listen for messages from the main thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_QUEUE_STATUS') {
    getQueueStatus().then(status => {
      event.ports[0].postMessage(status);
    });
  }
});

// Get queue status
async function getQueueStatus() {
  try {
    const db = await openFormQueueDB();
    const transaction = db.transaction(['submissions'], 'readonly');
    const store = transaction.objectStore('submissions');
    const submissions = await store.getAll();
    
    return {
      count: submissions.length,
      pending: submissions.filter(s => s.status === 'pending').length,
      failed: submissions.filter(s => s.retries >= 3).length
    };
  } catch (error) {
    return { count: 0, pending: 0, failed: 0, error: error.message };
  }
}
