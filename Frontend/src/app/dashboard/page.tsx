'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { StrategiesPanel } from '../../components/StrategiesPanel';
import { BacktestingPanel } from '../../components/BacktestingPanel';
import { PerformancePanel } from '../../components/PerformancePanel';
import { ExchangePanel } from '../../components/ExchangePanel';
import Header from '../../components/Header';

export default function DashboardPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl mb-2" style={{ color: 'var(--foreground)' }}>Trading Dashboard</h1>
          <p style={{ color: 'var(--muted-foreground)' }}>Manage your strategies, run backtests, and monitor performance</p>
        </div>

        <Tabs defaultValue="strategies" className="space-y-6">
          <TabsList style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <TabsTrigger value="strategies">Strategies</TabsTrigger>
            <TabsTrigger value="backtesting">Backtesting</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="exchanges">Exchanges</TabsTrigger>
          </TabsList>

          <TabsContent value="strategies">
            <StrategiesPanel />
          </TabsContent>

          <TabsContent value="backtesting">
            <BacktestingPanel />
          </TabsContent>

          <TabsContent value="performance">
            <PerformancePanel />
          </TabsContent>

          <TabsContent value="exchanges">
            <ExchangePanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
