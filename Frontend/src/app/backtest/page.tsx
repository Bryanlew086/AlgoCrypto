'use client';

import Header from '../../components/Header';
import { BacktestingPanel } from '../../components/BacktestingPanel';

export default function Backtest() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl mb-2" style={{ color: 'var(--foreground)' }}>Backtesting</h1>
          <p style={{ color: 'var(--muted-foreground)' }}>Test your strategies against historical data</p>
        </div>
        <BacktestingPanel />
      </div>
    </div>
  );
}
