/**
 * Performance monitoring dashboard for Cedar Ridge
 * Real-time analytics and performance metrics visualization
 */

'use client';

import React, { useState, useEffect } from 'react';
import { webVitals } from '@/lib/monitoring/vitals';
import { useAnalytics } from '@/components/analytics/AnalyticsProvider';

interface MetricData {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  threshold_good: number;
  threshold_poor: number;
  trend?: 'up' | 'down' | 'stable';
}

interface DashboardData {
  overall_rating: 'good' | 'needs-improvement' | 'poor';
  metrics: MetricData[];
  pageViews: number;
  uniqueVisitors: number;
  bounceRate: number;
  avgSessionDuration: number;
  topPages: Array<{ path: string; views: number; performance: number }>;
  topEvents: Array<{ event: string; count: number }>;
  errors: Array<{ type: string; count: number; lastSeen: string }>;
}

/**
 * Main performance dashboard component
 */
export function PerformanceDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h');
  const { isInitialized } = useAnalytics();

  useEffect(() => {
    if (isInitialized) {
      loadDashboardData();
    }
  }, [isInitialized, timeRange]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // In a real implementation, this would fetch from your analytics API
      const mockData: DashboardData = {
        overall_rating: 'good',
        metrics: [
          { name: 'LCP', value: 1200, rating: 'good', threshold_good: 2500, threshold_poor: 4000, trend: 'down' },
          { name: 'FID', value: 45, rating: 'good', threshold_good: 100, threshold_poor: 300, trend: 'stable' },
          { name: 'CLS', value: 0.08, rating: 'good', threshold_good: 0.1, threshold_poor: 0.25, trend: 'up' },
          { name: 'FCP', value: 900, rating: 'good', threshold_good: 1800, threshold_poor: 3000, trend: 'down' },
          { name: 'TTFB', value: 400, rating: 'good', threshold_good: 800, threshold_poor: 1800, trend: 'stable' }
        ],
        pageViews: 1247,
        uniqueVisitors: 892,
        bounceRate: 34.2,
        avgSessionDuration: 245,
        topPages: [
          { path: '/', views: 456, performance: 92 },
          { path: '/programs', views: 234, performance: 89 },
          { path: '/20th-anniversary', views: 198, performance: 95 },
          { path: '/contact', views: 167, performance: 91 },
          { path: '/about', views: 143, performance: 88 }
        ],
        topEvents: [
          { event: 'Page View', count: 1247 },
          { event: 'Program Viewed', count: 189 },
          { event: 'Contact Form Started', count: 67 },
          { event: 'Gallery Image Viewed', count: 234 },
          { event: 'Contact Form Completed', count: 45 }
        ],
        errors: [
          { type: 'JavaScript Error', count: 3, lastSeen: '2 hours ago' },
          { type: 'Network Error', count: 1, lastSeen: '4 hours ago' },
          { type: 'Form Validation Error', count: 8, lastSeen: '1 hour ago' }
        ]
      };

      // Add current Web Vitals data
      const currentVitals = webVitals.getPerformanceSummary();
      if (currentVitals.metrics.length > 0) {
        mockData.overall_rating = currentVitals.overall_rating;
        mockData.metrics = currentVitals.metrics.map(metric => ({
          ...metric,
          trend: 'stable' as const
        }));
      }

      setData(mockData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isInitialized) {
    return (
      <div className="p-6 bg-gray-100 rounded-lg">
        <p className="text-gray-600">Analytics not initialized. Please enable analytics to view dashboard.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 bg-white rounded-lg shadow">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 bg-red-50 rounded-lg">
        <p className="text-red-600">Failed to load dashboard data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-cr-forest">Performance Dashboard</h2>
        <div className="flex gap-2">
          {(['1h', '24h', '7d', '30d'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                timeRange === range
                  ? 'bg-cr-forest text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Overall Status */}
      <OverallStatus rating={data.overall_rating} />

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Page Views"
          value={data.pageViews.toLocaleString()}
          change="+12%"
          trend="up"
        />
        <MetricCard
          title="Unique Visitors"
          value={data.uniqueVisitors.toLocaleString()}
          change="+8%"
          trend="up"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${data.bounceRate}%`}
          change="-3%"
          trend="down"
        />
        <MetricCard
          title="Avg Session"
          value={formatDuration(data.avgSessionDuration)}
          change="+15%"
          trend="up"
        />
      </div>

      {/* Core Web Vitals */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Core Web Vitals</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {data.metrics.map(metric => (
            <VitalsCard key={metric.name} metric={metric} />
          ))}
        </div>
      </div>

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Top Pages</h3>
          <TopPagesTable pages={data.topPages} />
        </div>

        {/* Top Events */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Top Events</h3>
          <TopEventsTable events={data.topEvents} />
        </div>
      </div>

      {/* Error Monitoring */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Recent Errors</h3>
        <ErrorsTable errors={data.errors} />
      </div>
    </div>
  );
}

/**
 * Overall status indicator
 */
function OverallStatus({ rating }: { rating: 'good' | 'needs-improvement' | 'poor' }) {
  const statusConfig = {
    good: { color: 'green', text: 'Excellent Performance', icon: '🟢' },
    'needs-improvement': { color: 'yellow', text: 'Good Performance', icon: '🟡' },
    poor: { color: 'red', text: 'Needs Attention', icon: '🔴' }
  };

  const config = statusConfig[rating];

  return (
    <div className={`bg-${config.color}-50 border border-${config.color}-200 rounded-lg p-4`}>
      <div className="flex items-center">
        <span className="text-2xl mr-3">{config.icon}</span>
        <div>
          <h3 className={`text-lg font-semibold text-${config.color}-800`}>
            {config.text}
          </h3>
          <p className={`text-sm text-${config.color}-600`}>
            Your website is performing well across all key metrics.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Metric card component
 */
function MetricCard({ 
  title, 
  value, 
  change, 
  trend 
}: { 
  title: string; 
  value: string; 
  change: string; 
  trend: 'up' | 'down' | 'stable'; 
}) {
  const trendColor = trend === 'up' ? 'text-green-600' : 
                    trend === 'down' ? 'text-red-600' : 
                    'text-gray-600';
  
  const trendIcon = trend === 'up' ? '↗' : 
                   trend === 'down' ? '↘' : 
                   '→';

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h4 className="text-sm font-medium text-gray-600 mb-1">{title}</h4>
      <div className="flex items-center justify-between">
        <span className="text-2xl font-bold text-gray-900">{value}</span>
        <span className={`text-sm font-medium ${trendColor}`}>
          {trendIcon} {change}
        </span>
      </div>
    </div>
  );
}

/**
 * Web Vitals card component
 */
function VitalsCard({ metric }: { metric: MetricData }) {
  const ratingColor = metric.rating === 'good' ? 'green' : 
                     metric.rating === 'needs-improvement' ? 'yellow' : 
                     'red';

  const formatValue = (name: string, value: number) => {
    if (name === 'CLS') return value.toFixed(3);
    return Math.round(value).toString();
  };

  const getUnit = (name: string) => {
    if (name === 'CLS') return '';
    return 'ms';
  };

  return (
    <div className="bg-white border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-medium text-gray-600">{metric.name}</h4>
        <span className={`w-3 h-3 rounded-full bg-${ratingColor}-500`}></span>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">
        {formatValue(metric.name, metric.value)}
        <span className="text-sm font-normal text-gray-500 ml-1">
          {getUnit(metric.name)}
        </span>
      </div>
      <div className="text-xs text-gray-500">
        Target: &lt;{formatValue(metric.name, metric.threshold_good)}{getUnit(metric.name)}
      </div>
    </div>
  );
}

/**
 * Top pages table
 */
function TopPagesTable({ pages }: { pages: Array<{ path: string; views: number; performance: number }> }) {
  return (
    <div className="overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="text-left text-sm font-medium text-gray-600">
            <th className="pb-2">Page</th>
            <th className="pb-2">Views</th>
            <th className="pb-2">Performance</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {pages.map((page, index) => (
            <tr key={index} className="border-t border-gray-100">
              <td className="py-2 font-medium">{page.path}</td>
              <td className="py-2">{page.views.toLocaleString()}</td>
              <td className="py-2">
                <div className="flex items-center">
                  <div className="w-12 bg-gray-200 rounded-full h-2 mr-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full" 
                      style={{ width: `${page.performance}%` }}
                    ></div>
                  </div>
                  <span>{page.performance}%</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Top events table
 */
function TopEventsTable({ events }: { events: Array<{ event: string; count: number }> }) {
  const total = events.reduce((sum, event) => sum + event.count, 0);

  return (
    <div className="space-y-2">
      {events.map((event, index) => (
        <div key={index} className="flex items-center justify-between">
          <span className="text-sm font-medium">{event.event}</span>
          <div className="flex items-center">
            <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
              <div 
                className="bg-cr-copper h-2 rounded-full" 
                style={{ width: `${(event.count / total) * 100}%` }}
              ></div>
            </div>
            <span className="text-sm text-gray-600">{event.count}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Errors table
 */
function ErrorsTable({ errors }: { errors: Array<{ type: string; count: number; lastSeen: string }> }) {
  if (errors.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500">
        <span className="text-2xl mb-2 block">🎉</span>
        No errors detected in the selected time period.
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="text-left text-sm font-medium text-gray-600">
            <th className="pb-2">Error Type</th>
            <th className="pb-2">Count</th>
            <th className="pb-2">Last Seen</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {errors.map((error, index) => (
            <tr key={index} className="border-t border-gray-100">
              <td className="py-2 font-medium">{error.type}</td>
              <td className="py-2">
                <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                  error.count > 10 ? 'bg-red-100 text-red-800' :
                  error.count > 5 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {error.count}
                </span>
              </td>
              <td className="py-2 text-gray-600">{error.lastSeen}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Format duration in seconds to human-readable format
 */
function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

/**
 * Admin-only dashboard wrapper
 */
export function AdminDashboard() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple password protection (use proper auth in production)
    if (password === 'cedar2024') {
      setIsAuthorized(true);
    } else {
      alert('Incorrect password');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-center mb-6">Admin Dashboard</h2>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md mb-4"
              required
            />
            <button
              type="submit"
              className="w-full bg-cr-forest text-white py-2 rounded-md hover:bg-cr-forest-dark transition-colors"
            >
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <PerformanceDashboard />
      </div>
    </div>
  );
}
