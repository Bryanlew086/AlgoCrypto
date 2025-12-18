'use client';

import Header from '../../components/Header';
import { StrategiesPanel } from '../../components/StrategiesPanel';

export default function Strategy() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl mb-2" style={{ color: 'var(--foreground)' }}>Strategy Management</h1>
          <p style={{ color: 'var(--muted-foreground)' }}>Configure and manage your trading strategies</p>
        </div>
        <StrategiesPanel />
      </div>
    </div>
  );
}
