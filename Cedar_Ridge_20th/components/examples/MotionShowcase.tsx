/**
 * Motion system showcase - demonstrates all animation patterns
 * Remove this file in production, it's for testing and demonstration
 */
'use client';

import { useState } from 'react';
import { ScrollReveal, Timeline, TimelineStep } from '../motion/ScrollReveal';
import { PageTransition, StaggerChildren, StaggerItem } from '../motion/PageTransition';
import { Button } from '../ui/Button';
import { Card, GalleryCard, FeatureCard } from '../ui/Card';

export function MotionShowcase() {
  const [currentView, setCurrentView] = useState('scroll');

  const showcaseItems = [
    { id: 1, title: 'Summer Activities', image: '/demo/summer.jpg' },
    { id: 2, title: 'Winter Programs', image: '/demo/winter.jpg' },
    { id: 3, title: 'Year-round Events', image: '/demo/events.jpg' }
  ];

  const timelineEvents = [
    { year: '1985', event: 'Cedar Ridge Founded', description: 'Started as a small summer camp' },
    { year: '1995', event: 'First Expansion', description: 'Added year-round programming' },
    { year: '2005', event: 'Modern Facilities', description: 'Built new dining hall and cabins' },
    { year: '2015', event: 'Adventure Center', description: 'High ropes course and climbing wall' },
    { year: '2025', event: '20th Anniversary', description: 'Celebrating four decades of memories' }
  ];

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-16">
      {/* Navigation */}
      <div className="flex gap-4 justify-center">
        <Button 
          variant={currentView === 'scroll' ? 'primary' : 'secondary'}
          onClick={() => setCurrentView('scroll')}
        >
          Scroll Reveals
        </Button>
        <Button 
          variant={currentView === 'cards' ? 'primary' : 'secondary'}
          onClick={() => setCurrentView('cards')}
        >
          Card Interactions
        </Button>
        <Button 
          variant={currentView === 'timeline' ? 'primary' : 'secondary'}
          onClick={() => setCurrentView('timeline')}
        >
          Timeline
        </Button>
      </div>

      {/* Page Transition Wrapper */}
      <PageTransition layoutId={currentView}>
        {currentView === 'scroll' && (
          <div className="space-y-12">
            <h2 className="text-3xl font-bold text-center text-cr-forest">
              Scroll Reveal Animations
            </h2>
            
            {/* Basic scroll reveals with delays */}
            <div className="grid md:grid-cols-2 gap-8">
              <ScrollReveal>
                <div className="p-6 bg-cr-sand rounded-lg">
                  <h3 className="text-xl font-semibold mb-4">Fade In Default</h3>
                  <p>This content reveals with a subtle fade and slide up as you scroll.</p>
                </div>
              </ScrollReveal>
              
              <ScrollReveal delay={200}>
                <div className="p-6 bg-cr-cloud rounded-lg">
                  <h3 className="text-xl font-semibold mb-4">Delayed Reveal</h3>
                  <p>This content has a 200ms delay for a staggered effect.</p>
                </div>
              </ScrollReveal>
            </div>

            {/* Staggered children */}
            <StaggerChildren className="grid md:grid-cols-3 gap-6">
              {showcaseItems.map((item) => (
                <StaggerItem key={item.id}>
                  <div className="p-6 bg-white border border-cr-forest-6 rounded-lg shadow-sm">
                    <h4 className="font-semibold mb-2">{item.title}</h4>
                    <p className="text-sm text-cr-ink/70">Staggered reveal item</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerChildren>
          </div>
        )}

        {currentView === 'cards' && (
          <div className="space-y-12">
            <h2 className="text-3xl font-bold text-center text-cr-forest">
              Card Interactions
            </h2>
            
            {/* Gallery Cards */}
            <div className="grid md:grid-cols-3 gap-6">
              {showcaseItems.map((item) => (
                <GalleryCard
                  key={item.id}
                  src={item.image}
                  alt={item.title}
                  title={item.title}
                  description="Hover for parallax effect"
                  aspectRatio="landscape"
                />
              ))}
            </div>

            {/* Feature Cards */}
            <div className="grid md:grid-cols-2 gap-8">
              <FeatureCard
                icon="🏕️"
                title="Summer Programs"
                description="Experience the great outdoors with our comprehensive summer programs designed for all ages."
                href="/programs/summer"
                actionText="Learn more"
              />
              
              <FeatureCard
                icon="❄️"
                title="Winter Retreats"
                description="Cozy retreats in the heart of winter with activities for the whole family."
                href="/programs/winter"
                actionText="Explore retreats"
              />
            </div>

            {/* Parallax Card */}
            <Card 
              backgroundImage="/demo/hero-bg.jpg"
              variant="elevated"
              className="h-64 flex items-center justify-center text-center"
            >
              <div className="text-white">
                <h3 className="text-2xl font-bold mb-4">Parallax Background</h3>
                <p>The background image moves subtly on hover (4px constraint)</p>
              </div>
            </Card>
          </div>
        )}

        {currentView === 'timeline' && (
          <div className="space-y-12">
            <h2 className="text-3xl font-bold text-center text-cr-forest">
              Timeline Animation
            </h2>
            
            <Timeline className="max-w-4xl mx-auto">
              {timelineEvents.map((event, index) => (
                <TimelineStep key={event.year} index={index} className="mb-8">
                  <div className="flex items-start gap-6">
                    <div className="bg-cr-copper text-white px-4 py-2 rounded-lg font-bold min-w-[80px] text-center">
                      {event.year}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-cr-forest mb-2">
                        {event.event}
                      </h3>
                      <p className="text-cr-ink/70">{event.description}</p>
                    </div>
                  </div>
                </TimelineStep>
              ))}
            </Timeline>
          </div>
        )}
      </PageTransition>

      {/* Button Showcase */}
      <div className="border-t border-cr-forest-6 pt-12">
        <h3 className="text-xl font-semibold text-center mb-8">Button Interactions</h3>
        <div className="flex flex-wrap justify-center gap-4">
          <Button variant="primary" size="sm">
            Small Primary
          </Button>
          <Button variant="primary" size="md">
            Medium Primary
          </Button>
          <Button variant="primary" size="lg">
            Large Primary
          </Button>
          <Button variant="secondary" size="md">
            Secondary
          </Button>
          <Button variant="ghost" size="md">
            Ghost Button
          </Button>
          <Button variant="primary" size="md" isLoading>
            Loading...
          </Button>
        </div>
      </div>

      {/* Performance Notice */}
      <div className="bg-cr-sand p-6 rounded-lg">
        <h4 className="font-semibold mb-2">🔧 Performance Notes</h4>
        <ul className="text-sm space-y-1 text-cr-ink/70">
          <li>• Framer Motion is loaded dynamically only when needed</li>
          <li>• All animations respect prefers-reduced-motion settings</li>
          <li>• GPU-accelerated transforms for 60fps performance</li>
          <li>• IntersectionObserver used for efficient scroll detection</li>
          <li>• Total additional JS: ~90KB when Framer Motion loads</li>
        </ul>
      </div>
    </div>
  );
}
