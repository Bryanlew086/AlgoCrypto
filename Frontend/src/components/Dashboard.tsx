'use client';

import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react';

type Spark = { x: number; y: number };

function Sparkline({ data, color }: { data: Spark[]; color: string }) {
  return (
    <div style={{ height: 60 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, bottom: 0, left: 0, right: 0 }}>
          <Line type="monotone" dataKey="y" stroke={color} dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Dashboard() {
  const equity: Spark[] = useMemo(() => 
    Array.from({ length: 24 }).map((_, i) => ({ 
      x: i, 
      y: 10000 + i * 45 + Math.sin(i / 3) * 120 
    })), 
    []
  );
  
  const roe: Spark[] = useMemo(() => 
    Array.from({ length: 24 }).map((_, i) => ({ 
      x: i, 
      y: Math.cos(i / 4) * 7 
    })), 
    []
  );
  
  const trades: Spark[] = useMemo(() => 
    Array.from({ length: 24 }).map((_, i) => ({ 
      x: i, 
      y: 5 + Math.max(0, Math.sin(i / 2) * 4) 
    })), 
    []
  );

  const equityNow = equity[equity.length - 1]?.y ?? 0;
  const equityStart = equity[0]?.y ?? 1;
  const roePct = (((equityNow - equityStart) / equityStart) * 100).toFixed(2);
  const isPositive = parseFloat(roePct) >= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="grid auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <div className="card padded">
          <div className="kpi">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="label">ROE</span>
              {isPositive ? (
                <TrendingUp size={20} style={{ color: 'var(--success)' }} />
              ) : (
                <TrendingDown size={20} style={{ color: 'var(--danger)' }} />
              )}
            </div>
            <span className="value" style={{ color: isPositive ? 'var(--success)' : 'var(--danger)' }}>
              {roePct}%
            </span>
            <div style={{ marginTop: '12px' }}>
              <Sparkline data={roe} color="#22d3ee" />
            </div>
          </div>
        </div>

        <div className="card padded">
          <div className="kpi">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="label">Equity</span>
              <DollarSign size={20} style={{ color: 'var(--muted)' }} />
            </div>
            <span className="value">${equityNow.toFixed(2)}</span>
            <div style={{ marginTop: '12px' }}>
              <Sparkline data={equity} color="#6c7cff" />
            </div>
          </div>
        </div>

        <div className="card padded">
          <div className="kpi">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="label">Active Strategies</span>
              <Activity size={20} style={{ color: 'var(--muted)' }} />
            </div>
            <span className="value">3</span>
            <div style={{ marginTop: '12px' }}>
              <Sparkline data={trades} color="#ffb74d" />
            </div>
          </div>
        </div>

        <div className="card padded">
          <div className="kpi">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="label">24h Trades</span>
              <Activity size={20} style={{ color: 'var(--muted)' }} />
            </div>
            <span className="value">27</span>
            <div style={{ marginTop: '12px' }}>
              <Sparkline data={trades} color="#ba68c8" />
            </div>
          </div>
        </div>
      </div>

      <div className="card padded">
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>Performance Overview</h3>
          <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Equity and ROE trends over time</p>
        </div>
        <div style={{ height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={equity.map((e, i) => ({ 
              time: i, 
              equity: e.y, 
              roe: roe[i]?.y || 0 
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
              <XAxis dataKey="time" stroke="var(--muted)" style={{ fontSize: '12px' }} />
              <YAxis yAxisId="left" stroke="var(--muted)" style={{ fontSize: '12px' }} />
              <YAxis yAxisId="right" orientation="right" stroke="var(--muted)" style={{ fontSize: '12px' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'var(--panel)', 
                  border: '1px solid var(--border)',
                  borderRadius: '10px',
                  padding: '12px',
                  boxShadow: 'var(--shadow)'
                }} 
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Line 
                yAxisId="left" 
                type="monotone" 
                dataKey="equity" 
                stroke="var(--primary)" 
                strokeWidth={3}
                dot={false}
                name="Equity"
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="roe" 
                stroke="var(--accent)" 
                strokeWidth={3}
                dot={false}
                name="ROE %"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

