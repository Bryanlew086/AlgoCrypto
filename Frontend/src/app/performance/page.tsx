'use client';

import Header from '../../components/Header';
import { PerformancePanel } from '../../components/PerformancePanel';

export default function Performance() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl mb-2" style={{ color: 'var(--foreground)' }}>Performance Analytics</h1>
          <p style={{ color: 'var(--muted-foreground)' }}>Track and analyze your trading performance</p>
        </div>
        <PerformancePanel />
      </div>
    </div>
  );
}

