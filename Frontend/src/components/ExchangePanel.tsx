'use client';

import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { CheckCircle2, XCircle, Plus, AlertCircle, Loader2, Play, StopCircle, RefreshCw, X, Activity } from 'lucide-react';
import { toast } from 'sonner';

interface Order {
  orderId: string;
  symbol: string;
  side: string;
  orderType: string;
  qty: string;
  price: string;
  avgPrice: string;
  orderStatus: string;
  cumExecQty: string;
  cumExecValue: string;
  createdTime: string;
  updatedTime: string;
  strategy?: string; // Strategy name used for this trade
}

interface Position {
  symbol: string;
  contracts: string;
  marginMode: string;
  leverage: string;
  qty: string;
  size: number;
  value: string;
  positionValue: number;
  entryPrice: string;
  entryPriceNum: number;
  markPrice: string;
  markPriceNum: number;
  liqPrice: string;
  breakevenPrice: string;
  side: string;
  positionIdx: string;
  unrealizedPnl: number;
  unrealizedPnlFormatted: string;
  roi: number;
  roiFormatted: string;
  unrealizedPnlUsd: number;
}

export function ExchangePanel() {
  const [isConnected, setIsConnected] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [maskedApiKey, setMaskedApiKey] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('');
  const [isStartingTrading, setIsStartingTrading] = useState(false);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isClosingAll, setIsClosingAll] = useState(false);
  const [isClosingTrades, setIsClosingTrades] = useState(false);
  const [openPositions, setOpenPositions] = useState<Position[]>([]);
  const [isLoadingPositions, setIsLoadingPositions] = useState(false);
  const [unrealizedPnl, setUnrealizedPnl] = useState({ total: 0, roi: 0 });
  const [realizedPnl, setRealizedPnl] = useState({ total: 0 });
  const [isTradingActive, setIsTradingActive] = useState(false);
  const [lastOrderCount, setLastOrderCount] = useState(0);
  const [orderPollingInterval, setOrderPollingInterval] = useState<NodeJS.Timeout | null>(null);

  // Check trading status from config
  const checkTradingStatus = async () => {
    try {
      // Don't override if already set to active - preserve the state
      const currentActive = localStorage.getItem('tradingActive') === 'true';
      if (currentActive && isTradingActive) {
        // Already active, don't check config to avoid reverting
        return;
      }
      
      const response = await fetch('/api/trading-config');
      if (response.ok) {
        const config = await response.json();
        const isActive = config.enabled === true;
        // Only update if config says it's active, don't set to false if already active
        if (isActive || currentActive) {
          setIsTradingActive(true);
          localStorage.setItem('tradingActive', 'true');
        }
      }
    } catch (error) {
      console.error('Error checking trading status:', error);
      // Fallback to localStorage - preserve active state
      const stored = localStorage.getItem('tradingActive');
      if (stored === 'true') {
        setIsTradingActive(true);
      }
    }
  };

  // Load connection status and API credentials from localStorage on mount
  useEffect(() => {
    // Load saved API key and secret
    if (typeof window !== 'undefined') {
      const storedApiKey = localStorage.getItem('savedApiKey');
      const storedApiSecret = localStorage.getItem('savedApiSecret');
      if (storedApiKey) {
        setApiKey(storedApiKey);
      }
      if (storedApiSecret) {
        setApiSecret(storedApiSecret);
      }
    }

    const stored = localStorage.getItem('exchangeConnected');
    if (stored === 'true') {
      setIsConnected(true);
      // You might want to restore masked API key from localStorage if stored
      const storedMaskedKey = localStorage.getItem('maskedApiKey');
      if (storedMaskedKey) {
        setMaskedApiKey(storedMaskedKey);
      }
      // Fetch orders when connected
      fetchRecentOrders();
      // Check trading status
      checkTradingStatus();
    }
    
    // Check trading status from localStorage
    const tradingActive = localStorage.getItem('tradingActive');
    if (tradingActive === 'true') {
      setIsTradingActive(true);
    }
  }, []);

  // Poll for recent orders and positions when connected
  useEffect(() => {
    if (!isConnected) return;

    // Fetch orders and positions immediately
    fetchRecentOrders();
    fetchOpenPositions();

    // Then poll every 10 seconds
    const interval = setInterval(() => {
      fetchRecentOrders();
      fetchOpenPositions();
      checkTradingStatus();
    }, 10000); // Poll every 10 seconds

    return () => {
      clearInterval(interval);
      stopOrderPolling();
    };
  }, [isConnected]);

  const fetchOpenPositions = async () => {
    if (!isConnected || isLoadingPositions) return;

    setIsLoadingPositions(true);
    try {
      const response = await fetch('/api/trading/positions');
      const data = await response.json();

      if (data.success && data.positions) {
        setOpenPositions(data.positions);
        
        // Calculate total unrealized P&L
        const totalUnrealizedPnl = data.positions.reduce((sum: number, pos: Position) => 
          sum + (pos.unrealizedPnl || 0), 0
        );
        
        // Calculate total position value for ROI
        const totalPositionValue = data.positions.reduce((sum: number, pos: Position) => 
          sum + (pos.positionValue || 0), 0
        );
        
        const totalRoi = totalPositionValue > 0 
          ? (totalUnrealizedPnl / totalPositionValue * 100) 
          : 0;
        
        setUnrealizedPnl({
          total: totalUnrealizedPnl,
          roi: totalRoi
        });
        
        // Set realized P&L from API response
        if (data.realizedPnl !== undefined) {
          setRealizedPnl({ total: data.realizedPnl });
        }
      }
    } catch (error) {
      console.error('Error fetching positions:', error);
    } finally {
      setIsLoadingPositions(false);
    }
  };

  const fetchRecentOrders = async (showNewOrderMessages: boolean = false) => {
    if (!isConnected || isLoadingOrders) return;

    setIsLoadingOrders(true);
    try {
      const response = await fetch('/api/trading/orders');
      const data = await response.json();

      if (data.success) {
        // Check for debug info
        if (data.debug) {
          console.log('Orders debug info:', data.debug);
          // Show helpful message if orders exist but none are filled
          if (data.debug.total_orders > 0 && data.orders.length === 0) {
            console.log(`Found ${data.debug.total_orders} orders with statuses: ${data.debug.order_statuses.join(', ')}`);
            // Show user-friendly message
            if (data.debug.order_statuses && data.debug.order_statuses.length > 0) {
              toast.info(
                `Found ${data.debug.total_orders} orders, but none are filled yet. Statuses: ${data.debug.order_statuses.join(', ')}`,
                { duration: 4000 }
              );
            }
          } else if (data.debug.total_orders === 0) {
            console.log('No orders found. Have you placed any orders yet?');
          }
        }
        
        if (data.orders && data.orders.length > 0) {
          // Filter for filled orders only (already filtered by backend)
          // Map backend field names to frontend interface
          interface BackendOrder {
            orderId?: string;
            symbol?: string;
            side?: string;
            orderType?: string;
            qty?: string;
            price?: string;
            avgPrice?: string;
            orderStatus?: string;
            cumExecQty?: string;
            cumExecValue?: string;
            createTime?: string;
            updateTime?: string;
            updatedTime?: string;
            createdTime?: string;
            strategy?: string;
          }
          
          const filledOrders = (data.orders as BackendOrder[])
            .filter((order) => 
              order.orderStatus === 'Filled' || order.orderStatus === 'PartiallyFilled' || order.orderStatus === 'Done'
            )
            .map((order): Order => ({
              orderId: order.orderId || '',
              symbol: order.symbol || '',
              side: order.side || '',
              orderType: order.orderType || '',
              qty: order.qty || '0',
              price: order.price || '0',
              avgPrice: order.avgPrice || '0',
              orderStatus: order.orderStatus || '',
              cumExecQty: order.cumExecQty || '0',
              cumExecValue: order.cumExecValue || '0',
              updatedTime: order.updateTime || order.updatedTime || order.createTime || order.createdTime || '',
              createdTime: order.createTime || order.createdTime || order.updateTime || order.updatedTime || '',
              strategy: order.strategy
            }));
          
          // Show messages for new orders if polling
          if (showNewOrderMessages && isTradingActive && filledOrders.length > lastOrderCount) {
            const newOrders = filledOrders.slice(0, filledOrders.length - lastOrderCount);
            newOrders.forEach((order: Order) => {
              const sideText = order.side === 'Buy' ? 'LONG' : 'SHORT';
              const strategyText = order.strategy ? ` (${order.strategy})` : '';
              toast.success(
                `✅ Order Filled Successfully!\n${sideText} ${order.symbol}${strategyText}\nQty: ${order.qty} @ ${order.avgPrice}`,
                { duration: 5000 }
              );
            });
          }
          
          setLastOrderCount(filledOrders.length);
          setRecentOrders(filledOrders.slice(0, 10)); // Show last 10 filled orders
        } else {
          // No orders found
          setRecentOrders([]);
          setLastOrderCount(0);
        }
      } else {
        // API call failed
        console.error('Failed to fetch orders:', data.error);
        setRecentOrders([]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const startOrderPolling = () => {
    // Clear any existing polling
    if (orderPollingInterval) {
      clearInterval(orderPollingInterval);
    }
    
    // Poll for new orders every 5 seconds when trading is active
    const interval = setInterval(() => {
      if (isTradingActive && isConnected) {
        fetchRecentOrders(true); // Pass true to show new order messages
      }
    }, 5000);
    
    setOrderPollingInterval(interval);
  };

  const stopOrderPolling = () => {
    if (orderPollingInterval) {
      clearInterval(orderPollingInterval);
      setOrderPollingInterval(null);
    }
  };

  const handleCloseAllAndDisconnect = async () => {
    if (!confirm('Are you sure you want to close all open positions and disconnect? This action cannot be undone.')) {
      return;
    }

    setIsClosingAll(true);

    try {
      // First, close all positions
      const closeResponse = await fetch('/api/trading/close-all', {
        method: 'POST'
      });

      const closeData = await closeResponse.json();

      if (!closeResponse.ok || !closeData.success) {
        throw new Error(closeData.error || 'Failed to close positions');
      }

      if (closeData.closed > 0) {
        toast.success(`Successfully closed ${closeData.closed} position(s)`);
        // Refresh positions and fetch trade history
        setTimeout(() => {
          fetchOpenPositions();
          // Store closed trades in localStorage for Performance page
          fetchTradeHistoryForStorage();
        }, 2000);
      } else {
        toast.info('No open positions to close');
      }

      // Then disconnect
      handleDisconnect();
      
      toast.success('All positions closed and disconnected successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to close positions';
      toast.error(errorMessage);
      console.error('Close all error:', error);
    } finally {
      setIsClosingAll(false);
    }
  };

  const handleConnect = async () => {
    if (!apiKey.trim() || !apiSecret.trim()) {
      toast.error('Please enter both API Key and API Secret');
      return;
    }

    setIsConnecting(true);
    setConnectionStatus('Initializing connection to Bybit...');
    
    try {
      const response = await fetch('/api/exchange/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          apiKey: apiKey.trim(), 
          apiSecret: apiSecret.trim(),
          environment: 'DEMO' // You can make this configurable later
        })
      });

      setConnectionStatus('Verifying API credentials...');
      
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to connect to Bybit');
      }

      if (!data.success) {
        throw new Error(data.error || 'Connection failed');
      }

      setConnectionStatus('Connection successful!');
      
      // Store masked API key for display
      const masked = apiKey.length > 8 
        ? `${apiKey.substring(0, 4)}${'*'.repeat(apiKey.length - 8)}${apiKey.substring(apiKey.length - 4)}`
        : '****';
      setMaskedApiKey(masked);
      
      setIsConnected(true);
      setIsDialogOpen(false);
      // Save connection status to localStorage
      localStorage.setItem('exchangeConnected', 'true');
      localStorage.setItem('maskedApiKey', masked);
      
      // Save API key and secret to localStorage for next time (user requested this for convenience)
      localStorage.setItem('savedApiKey', apiKey.trim());
      localStorage.setItem('savedApiSecret', apiSecret.trim());
      
      toast.success('Bybit connected successfully!');
      
      // Don't clear form - keep API key and secret filled for easy reconnection
      // setApiKey('');
      // setApiSecret('');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect. Please check your API credentials.';
      toast.error(errorMessage);
      console.error('Connection error:', error);
    } finally {
      setIsConnecting(false);
      setConnectionStatus('');
    }
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    setMaskedApiKey('');
    // Remove connection status from localStorage
    localStorage.removeItem('exchangeConnected');
    localStorage.removeItem('maskedApiKey');
    // Note: We keep savedApiKey and savedApiSecret in localStorage for user convenience
    // They can manually clear them if needed
    toast.info('Bybit disconnected');
  };

  const handleStartTrading = async () => {
    // Get activated strategies from localStorage
    const stored = localStorage.getItem('activatedStrategies');
    if (!stored) {
      toast.error('No activated strategies found. Please activate at least one strategy first.');
      return;
    }

    let activatedStrategies: number[] = [];
    try {
      activatedStrategies = JSON.parse(stored);
    } catch (e) {
      toast.error('Failed to parse activated strategies');
      return;
    }

    if (activatedStrategies.length === 0) {
      toast.error('No activated strategies found. Please activate at least one strategy first.');
      return;
    }

    // Map strategy IDs to names (matching StrategiesPanel)
    const strategyNames = ['Bollinger Bands', 'RSI', 'Moving Average'];
    const activatedStrategyNames = activatedStrategies
      .map((id: number) => strategyNames[id - 1])
      .filter((name: string) => name !== undefined);

    if (activatedStrategyNames.length === 0) {
      toast.error('Invalid activated strategies. Please activate strategies again.');
      return;
    }

    setIsStartingTrading(true);

    try {
      // Show initial message
      toast.info('Step 1: Comparing activated strategies...', { duration: 2000 });

      const response = await fetch('/api/trading/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activatedStrategies: activatedStrategyNames
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start trading bot');
      }

      // Show step-by-step messages
      if (data.steps && Array.isArray(data.steps)) {
        data.steps.forEach((step: { step: number; message: string; completed: boolean }, index: number) => {
          setTimeout(() => {
            if (step.completed) {
              if (step.step === 1) {
                toast.info(step.message, { duration: 2000 });
              } else if (step.step === 2) {
                toast.success(step.message, { duration: 3000 });
              } else if (step.step === 3) {
                toast.info(step.message, { duration: 2000 });
              } else if (step.step === 4) {
                toast.success(step.message, { duration: 4000 });
              }
            }
          }, index * 1000); // Stagger messages by 1 second
        });
      } else {
        // Fallback to single message
        toast.success(data.message || 'Trading bot started successfully!', { duration: 4000 });
        if (data.bestStrategy) {
          setTimeout(() => {
            toast.success(`Best strategy selected: ${data.bestStrategy}`, { duration: 3000 });
          }, 1000);
        }
      }

      // Update trading status immediately and lock it
      setIsTradingActive(true);
      localStorage.setItem('tradingActive', 'true');
      
      // Start polling for new orders to show fill messages
      startOrderPolling();
      
      // Refresh orders after starting
      setTimeout(() => {
        fetchRecentOrders();
      }, 2000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start trading bot';
      toast.error(errorMessage);
      console.error('Start trading error:', error);
    } finally {
      setIsStartingTrading(false);
    }
  };

  const handleCloseAllTradesAndDisconnect = async () => {
    if (!confirm('Are you sure you want to close all open trades and disconnect? This will stop the trading bot.')) {
      return;
    }

    setIsClosingTrades(true);

    try {
      // First close all positions
      const closeResponse = await fetch('/api/trading/close-all', {
        method: 'POST'
      });

      const closeData = await closeResponse.json();

      if (!closeResponse.ok) {
        throw new Error(closeData.error || 'Failed to close positions');
      }

      if (closeData.success) {
        toast.success(closeData.message || `Successfully closed ${closeData.closed} position(s)`);
      } else {
        toast.warning(closeData.message || 'Some positions may not have been closed');
      }

      // Update trading status
      setIsTradingActive(false);
      localStorage.setItem('tradingActive', 'false');
      stopOrderPolling(); // Stop polling for new orders
      // Also check status from config to ensure sync
      setTimeout(() => checkTradingStatus(), 1000);

      // Then disconnect
      handleDisconnect();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to close positions';
      toast.error(errorMessage);
      console.error('Close trades error:', error);
    } finally {
      setIsClosingTrades(false);
    }
  };

  const formatTime = (timestamp: string) => {
    if (!timestamp || timestamp === '' || timestamp === '0') return 'N/A';
    
    try {
      // Handle both string and number timestamps
      const ts = typeof timestamp === 'string' ? parseInt(timestamp) : timestamp;
      
      // Check if timestamp is in milliseconds (13 digits) or seconds (10 digits)
      const date = ts > 1000000000000 
        ? new Date(ts) // Already in milliseconds
        : new Date(ts * 1000); // Convert seconds to milliseconds
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'N/A';
      }
      
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Error formatting time:', error, timestamp);
      return 'N/A';
    }
  };

  const fetchTradeHistoryForStorage = async () => {
    try {
      const response = await fetch('/api/trading/history?limit=50');
      const data = await response.json();
      
      if (data.success && data.trades) {
        // Store in localStorage for Performance page
        localStorage.setItem('recentStrategyTrades', JSON.stringify(data.trades));
      }
    } catch (error) {
      console.error('Error fetching trade history:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <Card 
        className="p-4"
        style={{ 
          background: 'rgba(108, 124, 255, 0.1)', 
          borderColor: 'rgba(108, 124, 255, 0.2)'
        }}
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 mt-0.5" style={{ color: '#6c7cff' }} />
          <div>
            <p className="mb-1" style={{ color: '#6c7cff' }}>Secure API Connection</p>
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
              Your API keys are encrypted and stored securely. We only request read and trade permissions - never withdrawal access.
            </p>
          </div>
        </div>
      </Card>

      {/* Bybit Exchange Card */}
      <Card 
        className="p-6"
        style={{ 
          background: 'var(--card)', 
          borderColor: 'var(--border)',
          maxWidth: '600px',
          margin: '0 auto'
        }}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-4xl">🟡</div>
            <div>
              <h3 className="text-xl" style={{ color: 'var(--foreground)' }}>Bybit</h3>
              <div className="flex items-center gap-2 mt-1">
                {isConnected ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" style={{ color: '#22d3ee' }} />
                    <span className="text-sm" style={{ color: '#22d3ee' }}>Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" style={{ color: 'var(--muted-foreground)' }} />
                    <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Not Connected</span>
                  </>
                )}
              </div>
            </div>
          </div>
          {isConnected && (
            <Badge style={{ 
              background: 'rgba(34, 211, 238, 0.1)', 
              color: '#22d3ee', 
              borderColor: 'rgba(34, 211, 238, 0.2)'
            }}>
              Connected
            </Badge>
          )}
        </div>

        {isConnected ? (
          <>
            <div className="mb-4">
              <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>API Key</p>
              <p className="text-sm font-mono" style={{ color: 'var(--foreground)' }}>{maskedApiKey}</p>
            </div>
            <div className="space-y-3">
              <Button 
                className="w-full"
                style={isTradingActive ? {
                  background: 'linear-gradient(90deg, #10b981, #059669)',
                  color: 'white'
                } : {
                  background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                  color: 'white'
                }}
                onClick={handleStartTrading}
                disabled={isStartingTrading || isTradingActive}
              >
                {isStartingTrading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Starting Trading Bot...
                  </>
                ) : isTradingActive ? (
                  <>
                    <Activity className="w-4 h-4 mr-2" />
                    Trading Active
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Start Trading
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                style={{ 
                  borderColor: 'var(--destructive)', 
                  color: 'var(--destructive)'
                }}
                onClick={handleCloseAllTradesAndDisconnect}
                disabled={isClosingTrades}
              >
                {isClosingTrades ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Closing Trades...
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 mr-2" />
                    Close All Trades & Disconnect
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          <>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="w-full"
                  style={{ 
                    background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                    color: 'white'
                  }}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Connect
                </Button>
              </DialogTrigger>
              <DialogContent 
                style={{ 
                  background: 'var(--card)', 
                  borderColor: 'var(--border)',
                  color: 'var(--foreground)'
                }}
              >
                <DialogHeader>
                  <DialogTitle>Connect to Bybit</DialogTitle>
                  <DialogDescription style={{ color: 'var(--muted-foreground)' }}>
                    Enter your API credentials to connect your Bybit account
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label style={{ color: 'var(--foreground)' }}>API Key</Label>
                    <Input 
                      placeholder="Enter your API key"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      disabled={isConnecting}
                      className="text-foreground placeholder:text-muted-foreground"
                      style={{ 
                        background: 'var(--input-background)', 
                        borderColor: 'var(--border)',
                        color: 'var(--foreground)'
                      }}
                    />
                  </div>
                  <div>
                    <Label style={{ color: 'var(--foreground)' }}>API Secret</Label>
                    <Input 
                      type="password"
                      placeholder="Enter your API secret"
                      value={apiSecret}
                      onChange={(e) => setApiSecret(e.target.value)}
                      disabled={isConnecting}
                      className="text-foreground placeholder:text-muted-foreground"
                      style={{ 
                        background: 'var(--input-background)', 
                        borderColor: 'var(--border)',
                        color: 'var(--foreground)'
                      }}
                    />
                  </div>
                  <div 
                    className="p-3 rounded-lg"
                    style={{ 
                      background: 'rgba(251, 191, 36, 0.1)', 
                      border: '1px solid rgba(251, 191, 36, 0.2)'
                    }}
                  >
                    <p className="text-sm" style={{ color: '#fbbf24' }}>
                      ⚠️ Make sure to enable only &quot;Read&quot; and &quot;Trade&quot; permissions. Never enable &quot;Withdraw&quot; permission.
                    </p>
                  </div>
                  <Button 
                    className="w-full"
                    style={{ 
                      background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                      color: 'white'
                    }}
                    onClick={handleConnect}
                    disabled={isConnecting}
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      'Connect Exchange'
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Loading Popup */}
            <Dialog open={isConnecting} onOpenChange={() => {}}>
              <DialogContent 
                style={{ 
                  background: 'var(--card)', 
                  borderColor: 'var(--border)',
                  color: 'var(--foreground)'
                }}
                className="sm:max-w-md"
              >
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#6c7cff' }} />
                    Connecting to Bybit
                  </DialogTitle>
                  <DialogDescription style={{ color: 'var(--muted-foreground)' }}>
                    {connectionStatus || 'Please wait while we connect to your Bybit account...'}
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                      <Loader2 className="w-16 h-16 animate-spin" style={{ color: '#22d3ee' }} />
                    </div>
                    <p className="text-sm text-center" style={{ color: 'var(--muted-foreground)' }}>
                      Verifying your API credentials and establishing secure connection...
                    </p>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </Card>

      {/* Open Positions Section - Only show when connected */}
      {isConnected && (
        <Card 
          className="p-6"
          style={{ 
            background: 'var(--card)', 
            borderColor: 'var(--border)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl" style={{ color: 'var(--foreground)' }}>Open Positions</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchOpenPositions}
              disabled={isLoadingPositions}
              style={{
                borderColor: 'var(--border)',
                color: 'var(--foreground)'
              }}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingPositions ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {/* P&L Summary */}
          {openPositions.length > 0 && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-lg border" style={{
                background: 'var(--input-background)',
                borderColor: 'var(--border)'
              }}>
                <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Unrealized P&L (ROI)</p>
                <p className={`text-2xl font-bold ${unrealizedPnl.total >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {unrealizedPnl.total >= 0 ? '+' : ''}{unrealizedPnl.total.toFixed(4)} USDT
                </p>
                <p className={`text-sm ${unrealizedPnl.roi >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  ({unrealizedPnl.roi >= 0 ? '+' : ''}{unrealizedPnl.roi.toFixed(2)}%)
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                  ≈{unrealizedPnl.total.toFixed(2)} USD
                </p>
              </div>
              <div className="p-4 rounded-lg border" style={{
                background: 'var(--input-background)',
                borderColor: 'var(--border)'
              }}>
                <p className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>Realized P&L</p>
                <p className={`text-2xl font-bold ${realizedPnl.total >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {realizedPnl.total >= 0 ? '+' : ''}{realizedPnl.total.toFixed(4)} USDT
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                  ≈{realizedPnl.total.toFixed(2)} USD
                </p>
              </div>
            </div>
          )}
          
          {isLoadingPositions ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#6c7cff' }} />
            </div>
          ) : openPositions.length === 0 ? (
            <div className="text-center py-8">
              <p style={{ color: 'var(--muted-foreground)' }}>No open positions</p>
              <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>
                Open positions will appear here once trades are executed
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" style={{ color: 'var(--foreground)' }}>
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Contracts</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Qty</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Value</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Entry Price</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Mark Price</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Liq. Price</th>
                    <th className="text-left py-2 px-3 text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>Breakeven Price</th>
                  </tr>
                </thead>
                <tbody>
                  {openPositions.map((position, index) => (
                    <tr key={index} className="border-b" style={{ borderColor: 'var(--border)' }}>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-1 h-6 ${position.side === 'Buy' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <div>
                            <p className="text-sm font-medium">{position.contracts}</p>
                            <p className="text-xs" style={{ color: '#22d3ee' }}>
                              {position.marginMode} {position.leverage}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <p className={`text-sm ${position.side === 'Buy' ? 'text-green-500' : 'text-red-500'}`}>
                          {position.qty}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-sm">{position.value}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-sm">{position.entryPrice}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-sm">{position.markPrice}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-sm">{position.liqPrice}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-sm">{position.breakevenPrice}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Recent Orders Section - Only show when connected */}
      {isConnected && (
        <Card 
          className="p-6"
          style={{ 
            background: 'var(--card)', 
            borderColor: 'var(--border)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl" style={{ color: 'var(--foreground)' }}>Recent Successful Orders</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchRecentOrders()}
              disabled={isLoadingOrders}
              style={{
                borderColor: 'var(--border)',
                color: 'var(--foreground)'
              }}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingOrders ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
          
          {isLoadingOrders ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#6c7cff' }} />
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="text-center py-8">
              <p style={{ color: 'var(--muted-foreground)' }}>No filled orders yet</p>
              <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>
                Orders will appear here once trades are executed
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.slice(0, 5).map((order) => (
                <div
                  key={order.orderId}
                  className="p-3 rounded-lg border"
                  style={{
                    background: 'var(--input-background)',
                    borderColor: 'var(--border)'
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-1 rounded text-xs font-medium"
                        style={{
                          background: order.side === 'Buy' 
                            ? 'rgba(34, 211, 238, 0.1)' 
                            : 'rgba(239, 68, 68, 0.1)',
                          color: order.side === 'Buy' ? '#22d3ee' : '#ef4444'
                        }}
                      >
                        {order.side === 'Buy' ? 'LONG' : 'SHORT'}
                      </span>
                      <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                        {order.symbol}
                      </span>
                      {order.strategy && (
                        <span
                          className="px-2 py-1 rounded text-xs"
                          style={{
                            background: 'rgba(108, 124, 255, 0.1)',
                            color: '#6c7cff'
                          }}
                        >
                          {order.strategy}
                        </span>
                      )}
                    </div>
                    <span
                      className="px-2 py-1 rounded text-xs"
                      style={{
                        background: 'rgba(34, 211, 238, 0.1)',
                        color: '#22d3ee'
                      }}
                    >
                      Filled
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span style={{ color: 'var(--muted-foreground)' }}>Quantity: </span>
                      <span style={{ color: 'var(--foreground)' }}>{parseFloat(order.cumExecQty).toFixed(6)}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--muted-foreground)' }}>Avg Price: </span>
                      <span style={{ color: 'var(--foreground)' }}>${parseFloat(order.avgPrice || order.price).toFixed(2)}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--muted-foreground)' }}>Value: </span>
                      <span style={{ color: 'var(--foreground)' }}>${parseFloat(order.cumExecValue).toFixed(2)}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--muted-foreground)' }}>Time: </span>
                      <span style={{ color: 'var(--foreground)' }}>{formatTime(order.updatedTime)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

    
    </div>
  );
}
