'use client';

import Header from '../components/Header';
import Hero from '../components/Hero';

export default function Landing() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <Hero />
      
      {/* Help Button */}
      <div 
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform z-50"
        style={{ 
          background: 'var(--card)', 
          border: '1px solid var(--border)',
          color: 'var(--foreground)'
        }}
      >
        <span className="text-2xl">?</span>
      </div>
    </div>
  );
}
