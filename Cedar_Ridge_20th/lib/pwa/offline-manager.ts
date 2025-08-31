/**
 * Offline manager for Cedar Ridge PWA
 * Handles service worker registration and form queue management
 */

'use client';

interface QueuedForm {
  id: string;
  data: any;
  timestamp: string;
  retries: number;
}

export class OfflineManager {
  private static instance: OfflineManager;
  private isRegistered = false;
  private registration: ServiceWorkerRegistration | null = null;

  static getInstance(): OfflineManager {
    if (!OfflineManager.instance) {
      OfflineManager.instance = new OfflineManager();
    }
    return OfflineManager.instance;
  }

  /**
   * Initialize the offline manager
   */
  async init(): Promise<void> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      console.log('🏕️ Service workers not supported');
      return;
    }

    try {
      // Register the service worker
      this.registration = await navigator.serviceWorker.register('/sw-minimal.js', {
        scope: '/'
      });

      console.log('🏕️ Cedar Ridge: Service worker registered');
      this.isRegistered = true;

      // Listen for service worker updates
      this.registration.addEventListener('updatefound', () => {
        console.log('🏕️ Cedar Ridge: Service worker update found');
      });

      // Listen for messages from service worker
      navigator.serviceWorker.addEventListener('message', this.handleSWMessage.bind(this));

      // Setup online/offline listeners
      this.setupConnectivityListeners();

      // Process any queued forms on load
      this.processFormQueue();

    } catch (error) {
      console.error('🏕️ Cedar Ridge: Service worker registration failed:', error);
    }
  }

  /**
   * Setup connectivity listeners
   */
  private setupConnectivityListeners(): void {
    window.addEventListener('online', () => {
      console.log('🏕️ Cedar Ridge: Back online');
      
      // Notify service worker we're online
      if (this.registration?.active) {
        this.registration.active.postMessage({ type: 'ONLINE' });
      }
      
      // Process form queue
      this.processFormQueue();
      
      // Show notification
      this.showConnectionStatus('online');
    });

    window.addEventListener('offline', () => {
      console.log('🏕️ Cedar Ridge: Gone offline');
      this.showConnectionStatus('offline');
    });
  }

  /**
   * Handle messages from service worker
   */
  private handleSWMessage(event: MessageEvent): void {
    const { data } = event;
    
    if (data.type === 'STORE_DATA') {
      // Store data in localStorage as fallback
      try {
        localStorage.setItem(data.key, data.value);
      } catch (error) {
        console.warn('🏕️ Cedar Ridge: Failed to store data in localStorage:', error);
      }
    }
  }

  /**
   * Show connection status to user
   */
  private showConnectionStatus(status: 'online' | 'offline'): void {
    // Remove any existing status indicators
    const existingIndicator = document.getElementById('connection-status');
    if (existingIndicator) {
      existingIndicator.remove();
    }

    const indicator = document.createElement('div');
    indicator.id = 'connection-status';
    indicator.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      color: white;
      transform: translateX(100%);
      transition: transform 0.3s ease;
      max-width: 300px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;

    if (status === 'online') {
      indicator.style.backgroundColor = '#10B981';
      indicator.innerHTML = '✅ Back online - Processing queued messages...';
    } else {
      indicator.style.backgroundColor = '#F59E0B';
      indicator.innerHTML = '📡 Offline mode - Contact info still available';
    }

    document.body.appendChild(indicator);

    // Animate in
    setTimeout(() => {
      indicator.style.transform = 'translateX(0)';
    }, 100);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      indicator.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (indicator.parentNode) {
          indicator.parentNode.removeChild(indicator);
        }
      }, 300);
    }, 5000);
  }

  /**
   * Queue form for offline submission
   */
  async queueForm(formData: any): Promise<void> {
    const queueKey = 'cedar-ridge-form-queue';
    
    try {
      // Get existing queue
      const existingQueue = localStorage.getItem(queueKey);
      const queue: QueuedForm[] = existingQueue ? JSON.parse(existingQueue) : [];
      
      // Add new form to queue
      const queuedForm: QueuedForm = {
        id: Date.now().toString(),
        data: formData,
        timestamp: new Date().toISOString(),
        retries: 0
      };
      
      queue.push(queuedForm);
      
      // Save updated queue
      localStorage.setItem(queueKey, JSON.stringify(queue));
      
      console.log('🏕️ Cedar Ridge: Form queued for offline submission');
      
      // Show user feedback
      this.showQueuedFormNotification();
      
    } catch (error) {
      console.error('🏕️ Cedar Ridge: Failed to queue form:', error);
    }
  }

  /**
   * Process queued forms
   */
  async processFormQueue(): Promise<void> {
    if (!navigator.onLine) {
      return;
    }

    const queueKey = 'cedar-ridge-form-queue';
    
    try {
      const queueData = localStorage.getItem(queueKey);
      if (!queueData) {
        return;
      }

      const queue: QueuedForm[] = JSON.parse(queueData);
      if (queue.length === 0) {
        return;
      }

      console.log(`🏕️ Cedar Ridge: Processing ${queue.length} queued forms`);
      
      const remainingQueue: QueuedForm[] = [];
      let processedCount = 0;

      for (const form of queue) {
        try {
          const response = await fetch('/api/contact', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(form.data)
          });

          if (response.ok) {
            processedCount++;
            console.log('🏕️ Cedar Ridge: Queued form submitted successfully');
          } else {
            // Increment retry count
            form.retries++;
            if (form.retries < 3) {
              remainingQueue.push(form);
            } else {
              console.log('🏕️ Cedar Ridge: Form failed after 3 retries');
            }
          }
        } catch (error) {
          // Keep in queue for retry
          form.retries++;
          if (form.retries < 3) {
            remainingQueue.push(form);
          }
          console.warn('🏕️ Cedar Ridge: Failed to submit queued form:', error);
        }
      }

      // Update queue with remaining forms
      localStorage.setItem(queueKey, JSON.stringify(remainingQueue));
      
      // Show success notification
      if (processedCount > 0) {
        this.showProcessedFormsNotification(processedCount);
      }

    } catch (error) {
      console.error('🏕️ Cedar Ridge: Failed to process form queue:', error);
    }
  }

  /**
   * Get form queue status
   */
  getQueueStatus(): { count: number; forms: QueuedForm[] } {
    try {
      const queueData = localStorage.getItem('cedar-ridge-form-queue');
      const queue: QueuedForm[] = queueData ? JSON.parse(queueData) : [];
      
      return {
        count: queue.length,
        forms: queue
      };
    } catch (error) {
      return { count: 0, forms: [] };
    }
  }

  /**
   * Clear the form queue
   */
  clearQueue(): void {
    localStorage.removeItem('cedar-ridge-form-queue');
  }

  /**
   * Show notification for queued form
   */
  private showQueuedFormNotification(): void {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(-100%);
      z-index: 10000;
      background: #3B82F6;
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      transition: transform 0.3s ease;
      max-width: 90vw;
      text-align: center;
    `;
    
    notification.innerHTML = '💾 Message saved! It will be sent when you reconnect.';
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateX(-50%) translateY(0)';
    }, 100);
    
    // Auto-hide after 4 seconds
    setTimeout(() => {
      notification.style.transform = 'translateX(-50%) translateY(-100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 4000);
  }

  /**
   * Show notification for processed forms
   */
  private showProcessedFormsNotification(count: number): void {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(-100%);
      z-index: 10000;
      background: #10B981;
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      transition: transform 0.3s ease;
      max-width: 90vw;
      text-align: center;
    `;
    
    notification.innerHTML = `✅ ${count} queued message${count > 1 ? 's' : ''} sent successfully!`;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateX(-50%) translateY(0)';
    }, 100);
    
    // Auto-hide after 4 seconds
    setTimeout(() => {
      notification.style.transform = 'translateX(-50%) translateY(-100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 4000);
  }

  /**
   * Check if offline functionality is available
   */
  isOfflineReady(): boolean {
    return this.isRegistered && 'serviceWorker' in navigator;
  }

  /**
   * Force update the service worker
   */
  async updateServiceWorker(): Promise<void> {
    if (this.registration) {
      await this.registration.update();
    }
  }

  /**
   * Unregister service worker (for development)
   */
  async unregister(): Promise<void> {
    if (this.registration) {
      await this.registration.unregister();
      this.isRegistered = false;
      console.log('🏕️ Cedar Ridge: Service worker unregistered');
    }
  }
}

// Export singleton instance
export const offlineManager = OfflineManager.getInstance();

/**
 * React hook for offline functionality
 */
export function useOfflineManager() {
  const [isOnline, setIsOnline] = React.useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queueStatus, setQueueStatus] = React.useState({ count: 0, forms: [] });

  React.useEffect(() => {
    // Initialize offline manager
    offlineManager.init();

    // Setup online/offline listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Update queue status periodically
    const updateQueueStatus = () => {
      setQueueStatus(offlineManager.getQueueStatus());
    };

    updateQueueStatus();
    const interval = setInterval(updateQueueStatus, 5000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  return {
    isOnline,
    queueStatus,
    queueForm: offlineManager.queueForm.bind(offlineManager),
    processQueue: offlineManager.processFormQueue.bind(offlineManager),
    clearQueue: offlineManager.clearQueue.bind(offlineManager),
    isOfflineReady: offlineManager.isOfflineReady.bind(offlineManager)
  };
}

// Type definitions for React
declare global {
  namespace React {
    function useState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
    function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  }
}
