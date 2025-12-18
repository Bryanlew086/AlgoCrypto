'use client';

import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// Strategy mapping
const strategyNameMap: { [key: string]: string } = {
  'Bollinger_Bands': 'Bollinger Bands',
  'Moving_Average': 'Moving Average',
  'RSI': 'RSI'
};

const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981'];

// Strategy ID to name mapping (must match StrategiesPanel)
const strategyIdToName: { [key: number]: string } = {
  1: 'Bollinger Bands',
  2: 'RSI',
  3: 'Moving Average'
};

export function PerformancePanel() {
  const [strategyBreakdown, setStrategyBreakdown] = useState<Array<{ name: string; value: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [recentStrategyTrades, setRecentStrategyTrades] = useState<Array<{ id: string; strategy: string; pair: string; entry: number; exit: number; time: string }>>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoadingTrades, setIsLoadingTrades] = useState(false);

  const fetchTradeHistory = async () => {
    const connectionStatus = localStorage.getItem('exchangeConnected');
    if (connectionStatus !== 'true') {
      setRecentStrategyTrades([]);
      return;
    }

    setIsLoadingTrades(true);
    try {
      const response = await fetch('/api/trading/history?limit=50');
      const data = await response.json();

      if (data.success && data.trades) {
        // Format trades for display
        interface TradeData {
          id?: string;
          orderId?: string;
          strategy?: string;
          symbol?: string;
          entryPrice?: string;
          exitPrice?: string;
          updatedTime?: string;
        }
        
        const formattedTrades = data.trades.map((trade: TradeData) => {
          // Map backend strategy name to frontend name
          const strategyName = (trade.strategy && strategyNameMap[trade.strategy]) || trade.strategy || 'Unknown';
          
          return {
            id: trade.id || trade.orderId || '',
            strategy: strategyName,
            pair: trade.symbol || 'N/A',
            entry: parseFloat(trade.entryPrice || '0'),
            exit: parseFloat(trade.exitPrice || '0'),
            time: trade.updatedTime ? new Date(parseInt(trade.updatedTime)).toLocaleString() : 'N/A'
          };
        });
        
        setRecentStrategyTrades(formattedTrades);
        
        // Also store in localStorage for persistence
        localStorage.setItem('recentStrategyTrades', JSON.stringify(formattedTrades));
      } else {
        // Try to load from localStorage as fallback
        const stored = localStorage.getItem('recentStrategyTrades');
        if (stored) {
          try {
            setRecentStrategyTrades(JSON.parse(stored));
          } catch (e) {
            console.error('Error loading stored trades:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching trade history:', error);
      // Try to load from localStorage as fallback
      const stored = localStorage.getItem('recentStrategyTrades');
      if (stored) {
        try {
          setRecentStrategyTrades(JSON.parse(stored));
        } catch (e) {
          console.error('Error loading stored trades:', e);
        }
      }
    } finally {
      setIsLoadingTrades(false);
    }
  };

  useEffect(() => {
    // Load activated strategies from localStorage (shared with StrategiesPanel)
    const stored = localStorage.getItem('activatedStrategies');
    if (stored) {
      try {
        const activatedIds = JSON.parse(stored) as number[];
        if (activatedIds.length > 0) {
          // Calculate equal percentage for each activated strategy
          const percentage = 100 / activatedIds.length;
          const breakdown = activatedIds.map(id => ({
            name: strategyIdToName[id] || `Strategy ${id}`,
            value: Math.round(percentage * 100) / 100 // Round to 2 decimal places
          }));
          setStrategyBreakdown(breakdown);
        } else {
          setStrategyBreakdown([]);
        }
      } catch (e) {
        console.error('Error loading activated strategies:', e);
        setStrategyBreakdown([]);
      }
    } else {
      setStrategyBreakdown([]);
    }
    setIsLoading(false);

    // Check if API is connected
    const connectionStatus = localStorage.getItem('exchangeConnected');
    setIsConnected(connectionStatus === 'true');

    // Fetch trade history if connected
    if (connectionStatus === 'true') {
      fetchTradeHistory();
    } else {
      setRecentStrategyTrades([]);
    }

    // Poll for trade history updates every 30 seconds when connected
    let interval: NodeJS.Timeout | null = null;
    if (connectionStatus === 'true') {
      interval = setInterval(fetchTradeHistory, 30000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Strategy Breakdown */}
      <Card 
        className="p-6" 
        style={{ 
          background: 'var(--card)', 
          borderColor: 'var(--border)'
        }}
      >
        <h3 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Strategy Breakdown</h3>
        {isLoading ? (
          <div className="text-center py-8" style={{ color: 'var(--muted-foreground)' }}>
            Loading...
          </div>
        ) : strategyBreakdown.length === 0 ? (
          <div className="text-center py-8" style={{ color: 'var(--muted-foreground)' }}>
            <p className="text-lg mb-2">No strategies activated yet</p>
            <p className="text-sm">0% - Activate strategies on the Strategies page to see breakdown</p>
          </div>
        ) : (
          <div className="flex items-center gap-8">
            <ResponsiveContainer width="50%" height={250}>
              <PieChart>
                <Pie
                  data={strategyBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {strategyBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--card)', 
                    border: `1px solid var(--border)`,
                    borderRadius: '8px',
                    color: 'var(--foreground)'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3 flex-1">
              {strategyBreakdown.map((strategy, index) => (
                <div key={strategy.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index] }}
                    />
                    <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{strategy.name}</span>
                  </div>
                  <span style={{ color: 'var(--foreground)' }}>{strategy.value}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Recent Strategy Trades Table */}
      <Card 
        className="p-6" 
        style={{ 
          background: 'var(--card)', 
          borderColor: 'var(--border)'
        }}
      >
        <h3 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Recent Strategy Trade</h3>
        {isLoadingTrades ? (
          <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>
            <p className="text-sm">Loading trade history...</p>
          </div>
        ) : recentStrategyTrades.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>
            <p className="text-lg mb-2">No trades yet</p>
            <p className="text-sm">Connect your exchange API to start trading and see trade records here</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow style={{ borderColor: 'var(--border)' }}>
                <TableHead style={{ color: 'var(--muted-foreground)' }}>Strategy</TableHead>
                <TableHead style={{ color: 'var(--muted-foreground)' }}>Pair</TableHead>
                <TableHead style={{ color: 'var(--muted-foreground)' }}>Entry</TableHead>
                <TableHead style={{ color: 'var(--muted-foreground)' }}>Exit</TableHead>
                <TableHead style={{ color: 'var(--muted-foreground)' }}>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentStrategyTrades.map((trade) => (
                <TableRow 
                  key={trade.id} 
                  style={{ 
                    borderColor: 'var(--border)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <TableCell style={{ color: 'var(--foreground)' }}>{trade.strategy}</TableCell>
                  <TableCell style={{ color: 'var(--muted-foreground)' }}>{trade.pair}</TableCell>
                  <TableCell style={{ color: 'var(--muted-foreground)' }}>${trade.entry.toLocaleString()}</TableCell>
                  <TableCell style={{ color: 'var(--muted-foreground)' }}>${trade.exit.toLocaleString()}</TableCell>
                  <TableCell style={{ color: 'var(--muted-foreground)' }}>{trade.time}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
