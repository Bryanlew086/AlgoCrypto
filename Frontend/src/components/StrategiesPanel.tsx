'use client';

import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Play, Settings, TrendingUp, Activity, Percent, Plus, Loader2, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const baseStrategies = [
  {
    id: 1,
    name: 'Bollinger Bands',
    backendKey: 'Bollinger_Bands',
    description: 'Trades based on volatility bands and standard deviation. Uses upper and lower bands to identify entry and exit points.',
    avgReturn: 0,
    sharpeRatio: 0,
    active: false,
  },
  {
    id: 2,
    name: 'RSI',
    backendKey: 'RSI',
    description: 'Relative Strength Index strategy that identifies overbought/oversold conditions using RSI mean-reversion patterns',
    avgReturn: 0,
    sharpeRatio: 0,
    active: false,
  },
  {
    id: 3,
    name: 'Moving Average',
    backendKey: 'Moving_Average',
    description: 'Moving Average Cross strategy that uses short and long-term moving averages to identify trend changes and entry signals',
    avgReturn: 0,
    sharpeRatio: 0,
    active: false,
  },
];

export function StrategiesPanel() {
  const [strategies, setStrategies] = useState(baseStrategies);
  const [selectedStrategy, setSelectedStrategy] = useState(strategies[0]);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newStrategyName, setNewStrategyName] = useState('');
  const [newStrategyDescription, setNewStrategyDescription] = useState('');
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true);
  const [isRunningBacktest, setIsRunningBacktest] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState('1h');
  const [selectedTradingPair, setSelectedTradingPair] = useState('BTCUSDT');
  const [expandedStrategy, setExpandedStrategy] = useState<number | null>(null);
  // Initialize activated strategies from localStorage immediately
  const [activatedStrategies, setActivatedStrategies] = useState<number[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('activatedStrategies');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          console.error('Error loading activated strategies:', e);
          return [];
        }
      }
    }
    return [];
  });
  const [isActivating, setIsActivating] = useState(false);

  // Save activated strategies to localStorage whenever they change (but not on initial mount)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('activatedStrategies', JSON.stringify(activatedStrategies));
    }
  }, [activatedStrategies]);
  const [strategyVisualizations, setStrategyVisualizations] = useState<{ 
    [key: number]: {
      equity_curve?: Array<{ date: string; value: number }>;
      total_trades?: number;
      max_drawdown?: number;
      profit_factor?: number;
      sortino_ratio?: number;
    }
  }>({});

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleActivate = async (strategyId: number) => {
    try {
      setIsActivating(true);
      
      // Toggle activation state
      const isCurrentlyActivated = activatedStrategies.includes(strategyId);
      let newActivatedStrategies: number[];
      
      if (isCurrentlyActivated) {
        // Deactivate
        newActivatedStrategies = activatedStrategies.filter(id => id !== strategyId);
        setActivatedStrategies(newActivatedStrategies);
        // Ensure state is saved immediately
        if (typeof window !== 'undefined') {
          localStorage.setItem('activatedStrategies', JSON.stringify(newActivatedStrategies));
        }
        toast.success('Strategy deactivated');
      } else {
        // Activate
        newActivatedStrategies = [...activatedStrategies, strategyId];
        setActivatedStrategies(newActivatedStrategies);
        
        // Get activated strategy backend keys
        const activatedBackendKeys = strategies
          .filter(s => newActivatedStrategies.includes(s.id))
          .map(s => s.backendKey);
        
        // Compare activated strategies and update trading config
        const response = await fetch('/api/strategies/compare-and-activate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            activatedStrategies: activatedBackendKeys
          }),
        });
        
        const data = await response.json();
        
        if (data.success) {
          toast.success(`Strategy activated successfully`);
          // Ensure state is saved (it should be via useEffect, but double-check)
          if (typeof window !== 'undefined') {
            localStorage.setItem('activatedStrategies', JSON.stringify(newActivatedStrategies));
          }
        } else {
          toast.error(data.error || 'Failed to activate strategy');
          // Revert activation on error
          setActivatedStrategies(activatedStrategies);
        }
      }
    } catch (error) {
      console.error('Error activating strategy:', error);
      toast.error('Failed to activate strategy');
      // Revert activation on error
      setActivatedStrategies(activatedStrategies.filter(id => id !== strategyId));
    } finally {
      setIsActivating(false);
    }
  };

  const handleCreateStrategy = () => {
    if (!newStrategyName.trim()) {
      toast.error('Please enter a strategy name');
      return;
    }
    toast.success(`Strategy "${newStrategyName}" created successfully!`);
    setNewStrategyName('');
    setNewStrategyDescription('');
    setIsCreateDialogOpen(false);
  };

  const fetchMetrics = async () => {
    try {
      setIsLoadingMetrics(true);
      const response = await fetch('/api/strategies/metrics');
      const data = await response.json();

      if (data.success && data.results) {
        const updatedStrategies = baseStrategies.map((strategy) => {
          const metrics = data.results[strategy.backendKey];
          if (metrics) {
            return {
              ...strategy,
              avgReturn: metrics.roi * 100, // Convert to percentage
              sharpeRatio: metrics.sharpe_ratio,
            };
          }
          return strategy;
        });
        setStrategies(updatedStrategies);
        if (updatedStrategies.length > 0) {
          setSelectedStrategy(updatedStrategies[0]);
        }
      }
    } catch (error) {
      console.error('Failed to fetch strategy metrics:', error);
      toast.error('Failed to load strategy metrics');
    } finally {
      setIsLoadingMetrics(false);
    }
  };

  const handleRunBacktest = async () => {
    if (!selectedStrategy) {
      toast.error('Please select a strategy');
      return;
    }

    try {
      setIsRunningBacktest(true);
      
      // Call the backend API to run backtest
      const response = await fetch('/api/strategies/backtest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          strategy: selectedStrategy.name,
          timeframe: selectedTimeframe,
          tradingPair: selectedTradingPair
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Backtest failed');
      }

      // Update the strategy metrics with new results
      const updatedStrategies = strategies.map((strategy) => {
        if (strategy.id === selectedStrategy.id && data.results) {
          return {
            ...strategy,
            avgReturn: data.results.roi * 100, // Convert to percentage
            sharpeRatio: data.results.sharpe_ratio,
          };
        }
        return strategy;
      });
      setStrategies(updatedStrategies);

      // Store visualization data
      if (data.visualization) {
        setStrategyVisualizations((prev) => ({
          ...prev,
          [selectedStrategy.id]: {
            equity_curve: data.visualization.equity_curve || [],
            total_trades: data.results.total_trades,
            max_drawdown: data.results.max_drawdown,
            profit_factor: data.results.profit_factor,
            sortino_ratio: data.results.sortino_ratio || 0
          }
        }));
      }

      // Update selected strategy
      const updatedStrategy = updatedStrategies.find(s => s.id === selectedStrategy.id);
      if (updatedStrategy && data.results) {
        setSelectedStrategy({
          ...updatedStrategy,
          avgReturn: data.results.roi * 100,
          sharpeRatio: data.results.sharpe_ratio,
        });
      }
      
      toast.success(`Backtest completed for ${selectedStrategy.name}! ROI: ${(data.results.roi * 100).toFixed(2)}%, Sharpe: ${data.results.sharpe_ratio.toFixed(4)}`);
      setIsConfigOpen(false);
    } catch (error) {
      console.error('Failed to run backtest:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast.error(`Failed to run backtest: ${errorMessage}`);
    } finally {
      setIsRunningBacktest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Strategies</p>
              <p className="text-2xl text-foreground">{activatedStrategies.length}</p>
            </div>
            <Activity className="w-8 h-8" style={{ color: '#6c7cff' }} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Strategies</p>
              <p className="text-2xl text-foreground">3</p>
            </div>
            <TrendingUp className="w-8 h-8" style={{ color: '#22d3ee' }} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Avg Win Rate</p>
              <p className="text-2xl text-foreground">68%</p>
            </div>
            <Percent className="w-8 h-8" style={{ color: '#22d3ee' }} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Avg Return</p>
              <p className="text-2xl" style={{ color: '#22d3ee' }}>+12.2%</p>
            </div>
            <TrendingUp className="w-8 h-8" style={{ color: '#22d3ee' }} />
          </div>
        </Card>
      </div>

      {/* Strategies Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {strategies.map((strategy) => (
          <Card 
            key={strategy.id} 
            className="p-6 transition-colors hover:border-accent"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl mb-1 text-foreground">{strategy.name}</h3>
                <p className="text-sm text-muted-foreground">{strategy.description}</p>
              </div>
              {activatedStrategies.includes(strategy.id) && (
                <Badge 
                  variant="outline"
                  style={{ 
                    background: 'rgba(34, 211, 238, 0.2)', 
                    color: '#22d3ee', 
                    borderColor: '#22d3ee'
                  }}
                >
                  Activated
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Avg Return</p>
                {isLoadingMetrics ? (
                  <p className="text-foreground">Loading...</p>
                ) : (
                  <p style={{ color: '#22d3ee' }}>
                    {strategy.avgReturn >= 0 ? '+' : ''}
                    {strategy.avgReturn.toFixed(2)}%
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Sharpe Ratio</p>
                {isLoadingMetrics ? (
                  <p className="text-foreground">Loading...</p>
                ) : (
                  <p style={{ color: '#6c7cff' }}>
                    {strategy.sharpeRatio.toFixed(4)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => setSelectedStrategy(strategy)}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Backtest
                  </Button>
                </DialogTrigger>
                <DialogContent 
                  className="max-w-2xl"
                  style={{ 
                    background: 'var(--card)', 
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)'
                  }}
                >
                  <DialogHeader>
                    <DialogTitle>Backtest {selectedStrategy.name}</DialogTitle>
                    <DialogDescription style={{ color: 'var(--muted-foreground)' }}>
                      Run a backtest to evaluate strategy performance
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label style={{ color: 'var(--foreground)' }}>Trading Pair</Label>
                        <Select 
                          value={selectedTradingPair}
                          onValueChange={setSelectedTradingPair}
                        >
                          <SelectTrigger style={{ 
                            background: 'var(--input-background)', 
                            borderColor: 'var(--border)'
                          }}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent style={{ 
                            background: 'var(--card)', 
                            borderColor: 'var(--border)'
                          }}>
                            <SelectItem value="BTCUSDT">BTC/USDT</SelectItem>
                            <SelectItem value="ETHUSDT">ETH/USDT</SelectItem>
                            <SelectItem value="BNBUSDT">BNB/USDT</SelectItem>
                            <SelectItem value="ADAUSDT">ADA/USDT</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label style={{ color: 'var(--foreground)' }}>Timeframe</Label>
                        <Select 
                          value={selectedTimeframe}
                          onValueChange={setSelectedTimeframe}
                        >
                          <SelectTrigger style={{ 
                            background: 'var(--input-background)', 
                            borderColor: 'var(--border)'
                          }}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent style={{ 
                            background: 'var(--card)', 
                            borderColor: 'var(--border)'
                          }}>
                            <SelectItem value="1h">1 Hour</SelectItem>
                            <SelectItem value="4h">4 Hours</SelectItem>
                            <SelectItem value="1d">1 Day</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                          Uses data file: bybit_btc_{selectedTimeframe}_20210101_20241231.csv
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button 
                        className="flex-1"
                        style={{ 
                          background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                          color: 'white'
                        }}
                        onClick={handleRunBacktest}
                        disabled={isRunningBacktest}
                      >
                        {isRunningBacktest ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Running Backtest...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Run Backtest
                          </>
                        )}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsConfigOpen(false)}
                        disabled={isRunningBacktest}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {activatedStrategies.includes(strategy.id) ? (
                <Button 
                  className="flex-1"
                  variant="outline"
                  style={{ 
                    background: 'transparent',
                    color: '#ef4444',
                    borderColor: '#ef4444'
                  }}
                  onClick={() => handleActivate(strategy.id)}
                  disabled={isActivating}
                >
                  {isActivating ? 'Deactivating...' : 'Deactivate'}
                </Button>
              ) : (
                <Button 
                  className="flex-1"
                  style={{ 
                    background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                    color: 'white'
                  }}
                  onClick={() => handleActivate(strategy.id)}
                  disabled={isActivating}
                >
                  <Play className="w-4 h-4 mr-2" />
                  {isActivating ? 'Activating...' : 'Activate'}
                </Button>
              )}
            </div>

            {/* Expandable Visualization Section */}
            {strategyVisualizations[strategy.id] && (
              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                <Button
                  variant="ghost"
                  className="w-full justify-between"
                  onClick={() => setExpandedStrategy(expandedStrategy === strategy.id ? null : strategy.id)}
                  style={{ color: 'var(--foreground)' }}
                >
                  <span className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4" />
                    View Visualizations
                  </span>
                  {expandedStrategy === strategy.id ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </Button>

                {expandedStrategy === strategy.id && (() => {
                  const viz = strategyVisualizations[strategy.id];
                  if (!viz) return null;
                  
                  return (
                    <div className="mt-4 space-y-4">
                      {/* Equity Curve Chart */}
                      {viz.equity_curve && viz.equity_curve.length > 0 && (
                        <Card className="p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                          <h4 className="text-lg mb-4" style={{ color: 'var(--foreground)' }}>
                            Equity Curve
                          </h4>
                          <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={viz.equity_curve}>
                              <defs>
                                <linearGradient id={`colorValue-${strategy.id}`} x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                              <XAxis 
                                dataKey="date" 
                                stroke="var(--muted-foreground)"
                                tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                                angle={-45}
                                textAnchor="end"
                                height={60}
                              />
                              <YAxis 
                                stroke="var(--muted-foreground)"
                                tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                                label={{ value: 'Return (%)', angle: -90, position: 'insideLeft', style: { fill: 'var(--muted-foreground)', fontSize: 12 } }}
                              />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: 'var(--card)', 
                                  border: `1px solid var(--border)`,
                                  borderRadius: '8px',
                                  color: 'var(--foreground)'
                                }} 
                              />
                              <Area 
                                type="monotone" 
                                dataKey="value" 
                                stroke="#22d3ee" 
                                fillOpacity={1} 
                                fill={`url(#colorValue-${strategy.id})`} 
                                strokeWidth={2}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </Card>
                      )}

                      {/* Additional Metrics */}
                      <div className="grid grid-cols-2 gap-4">
                        <Card className="p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                          <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Total Trades</p>
                          <p className="text-xl" style={{ color: 'var(--foreground)' }}>
                            {viz.total_trades ?? 'N/A'}
                          </p>
                        </Card>
                        <Card className="p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                          <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Max Drawdown</p>
                          <p className="text-xl" style={{ color: 'var(--destructive)' }}>
                            {viz.max_drawdown !== undefined
                              ? `-${(viz.max_drawdown * 100).toFixed(2)}%`
                              : 'N/A'}
                          </p>
                        </Card>
                        <Card className="p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                          <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Profit Factor</p>
                          <p className="text-xl" style={{ color: 'var(--foreground)' }}>
                            {viz.profit_factor !== undefined
                              ? viz.profit_factor.toFixed(2)
                              : 'N/A'}
                          </p>
                        </Card>
                        <Card className="p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                          <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Sortino Ratio</p>
                          <p className="text-xl" style={{ color: 'var(--foreground)' }}>
                            {viz.sortino_ratio !== undefined
                              ? viz.sortino_ratio.toFixed(4)
                              : 'N/A'}
                          </p>
                        </Card>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
