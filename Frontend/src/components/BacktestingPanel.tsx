'use client';

import { useState } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Input } from './ui/input';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { CalendarIcon, Play, TrendingUp, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { toast } from 'sonner';

const mockBacktestData = [
  { date: '2024-01', value: 10000, trades: 12 },
  { date: '2024-02', value: 10850, trades: 15 },
  { date: '2024-03', value: 11200, trades: 18 },
  { date: '2024-04', value: 10900, trades: 14 },
  { date: '2024-05', value: 11800, trades: 20 },
  { date: '2024-06', value: 12350, trades: 17 },
  { date: '2024-07', value: 13100, trades: 22 },
  { date: '2024-08', value: 12800, trades: 16 },
  { date: '2024-09', value: 13900, trades: 25 },
  { date: '2024-10', value: 14500, trades: 21 },
  { date: '2024-11', value: 15200, trades: 24 },
];

export function BacktestingPanel() {
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [showResults, setShowResults] = useState(false);

  const handleRunBacktest = () => {
    setShowResults(true);
    toast.success('Backtest completed successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Configuration */}
      <Card 
        className="p-6" 
        style={{ 
          background: 'var(--card)', 
          borderColor: 'var(--border)'
        }}
      >
        <h2 className="text-2xl mb-6" style={{ color: 'var(--foreground)' }}>Backtest Configuration</h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <Label>Strategy</Label>
            <Select defaultValue="mean-reversion">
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
                <SelectItem value="mean-reversion">Mean Reversion</SelectItem>
                <SelectItem value="momentum">Momentum Trading</SelectItem>
                <SelectItem value="rsi">RSI Divergence</SelectItem>
                <SelectItem value="grid">Grid Trading</SelectItem>
                <SelectItem value="arbitrage">Arbitrage Bot</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Trading Pair</Label>
            <Select defaultValue="BTCUSDT">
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
            <Label>Start Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left"
                  style={{ 
                    background: 'var(--input-background)', 
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)'
                  }}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'PPP') : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                className="w-auto p-0"
                style={{ 
                  background: 'var(--card)', 
                  borderColor: 'var(--border)'
                }}
              >
                <Calendar
                  selected={startDate}
                  onSelect={setStartDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label>End Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left"
                  style={{ 
                    background: 'var(--input-background)', 
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)'
                  }}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'PPP') : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                className="w-auto p-0"
                style={{ 
                  background: 'var(--card)', 
                  borderColor: 'var(--border)'
                }}
              >
                <Calendar
                  selected={endDate}
                  onSelect={setEndDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label>Initial Capital (USDT)</Label>
            <Input 
              type="number" 
              defaultValue="10000" 
              style={{ 
                background: 'var(--input-background)', 
                borderColor: 'var(--border)'
              }}
            />
          </div>

          <div>
            <Label>Commission (%)</Label>
            <Input 
              type="number" 
              defaultValue="0.1" 
              step="0.01"
              style={{ 
                background: 'var(--input-background)', 
                borderColor: 'var(--border)'
              }}
            />
          </div>
        </div>

        <Button 
          className="mt-6"
          style={{ 
            background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
            color: 'white'
          }}
          onClick={handleRunBacktest}
        >
          <Play className="w-4 h-4 mr-2" />
          Run Backtest
        </Button>
      </Card>

      {/* Results */}
      {showResults && (
        <>
          {/* Performance Metrics */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card 
              className="p-4" 
              style={{ 
                background: 'var(--card)', 
                borderColor: 'var(--border)'
              }}
            >
              <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Total Return</p>
              <p className="text-2xl" style={{ color: '#22d3ee' }}>+52.0%</p>
              <div className="flex items-center gap-1 text-sm mt-1" style={{ color: '#22d3ee' }}>
                <TrendingUp className="w-4 h-4" />
                <span>$5,200</span>
              </div>
            </Card>

            <Card 
              className="p-4" 
              style={{ 
                background: 'var(--card)', 
                borderColor: 'var(--border)'
              }}
            >
              <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Max Drawdown</p>
              <p className="text-2xl" style={{ color: 'var(--destructive)' }}>-8.2%</p>
              <div className="flex items-center gap-1 text-sm mt-1" style={{ color: 'var(--destructive)' }}>
                <TrendingDown className="w-4 h-4" />
                <span>$820</span>
              </div>
            </Card>

            <Card 
              className="p-4" 
              style={{ 
                background: 'var(--card)', 
                borderColor: 'var(--border)'
              }}
            >
              <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Win Rate</p>
              <p className="text-2xl" style={{ color: 'var(--foreground)' }}>68.5%</p>
              <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>139/203 trades</p>
            </Card>

            <Card 
              className="p-4" 
              style={{ 
                background: 'var(--card)', 
                borderColor: 'var(--border)'
              }}
            >
              <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Sharpe Ratio</p>
              <p className="text-2xl" style={{ color: 'var(--foreground)' }}>2.34</p>
              <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Risk-adjusted</p>
            </Card>
          </div>

          {/* Equity Curve */}
          <Card 
            className="p-6" 
            style={{ 
              background: 'var(--card)', 
              borderColor: 'var(--border)'
            }}
          >
            <h3 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Equity Curve</h3>
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={mockBacktestData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" />
                <YAxis stroke="var(--muted-foreground)" />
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
                  stroke="#3b82f6" 
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          {/* Trade Statistics */}
          <Card 
            className="p-6" 
            style={{ 
              background: 'var(--card)', 
              borderColor: 'var(--border)'
            }}
          >
            <h3 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Trade Statistics</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Total Trades</p>
                <p className="text-2xl" style={{ color: 'var(--foreground)' }}>203</p>
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Avg Profit per Trade</p>
                <p className="text-2xl" style={{ color: '#22d3ee' }}>+$25.62</p>
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Avg Trade Duration</p>
                <p className="text-2xl" style={{ color: 'var(--foreground)' }}>4.3h</p>
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Largest Win</p>
                <p className="text-2xl" style={{ color: '#22d3ee' }}>+$342</p>
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Largest Loss</p>
                <p className="text-2xl" style={{ color: 'var(--destructive)' }}>-$156</p>
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>Profit Factor</p>
                <p className="text-2xl" style={{ color: 'var(--foreground)' }}>2.18</p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
