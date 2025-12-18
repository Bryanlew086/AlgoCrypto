import { TrendingUp, Zap, BarChart3, Shield } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';

interface HeroProps {
  onGetStarted?: () => void;
}

export default function Hero({ onGetStarted }: HeroProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const handleGetStarted = () => {
    if (onGetStarted) {
      onGetStarted();
    } else if (isAuthenticated) {
      router.push('/dashboard');
    } else {
      router.push('/auth');
    }
  };

  return (
    <div className="container mx-auto px-4 py-20">
      {/* Hero Section */}
      <div className="text-center mb-20">
        <h1 className="text-6xl mb-6 max-w-4xl mx-auto font-bold" style={{ color: 'var(--foreground)' }}>
          Quantitative Trading
          <br />
          <span 
            className="bg-clip-text text-transparent"
            style={{ 
              background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Made Simple
          </span>
        </h1>
        <p className="text-xl mb-8 max-w-2xl mx-auto" style={{ color: 'var(--muted-foreground)' }}>
          Empower your cryptocurrency trading with intelligent algorithms, pre-built strategies, and comprehensive backtesting tools.
        </p>
        <div className="flex gap-4 justify-center mb-8">
          <Link href="/login">
            <Button 
              size="lg" 
              style={{ 
                background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                color: 'white'
              }}
              onClick={handleGetStarted}
            >
              <Zap className="w-5 h-5 mr-2" />
              Start Trading
            </Button>
          </Link>
          <Link href="/strategy">
            <Button 
              size="lg" 
              variant="outline" 
              style={{ 
                borderColor: 'var(--border)', 
                color: 'var(--foreground)'
              }}
            >
              View Strategies
            </Button>
          </Link>
        </div>
        {/* Small icon below buttons */}
        <div className="flex justify-center">
          <TrendingUp className="w-6 h-6" style={{ color: 'var(--muted-foreground)' }} />
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid md:grid-cols-3 gap-6 mb-20">
        <Card 
          className="p-6" 
          style={{ 
            background: 'var(--card)', 
            borderColor: 'var(--border)'
          }}
        >
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
            style={{ background: 'rgba(108, 124, 255, 0.1)' }}
          >
            <TrendingUp className="w-6 h-6" style={{ color: '#6c7cff' }} />
          </div>
          <h3 className="text-xl mb-2" style={{ color: 'var(--foreground)' }}>Pre-Built Strategies</h3>
          <p style={{ color: 'var(--muted-foreground)' }}>
            Access a library of quantitative trading strategies powered by mathematical and statistical models.
          </p>
          {/* Icon below description */}
          <div className="mt-4 flex justify-center">
            <BarChart3 className="w-5 h-5" style={{ color: 'var(--muted-foreground)' }} />
          </div>
        </Card>

        <Card 
          className="p-6" 
          style={{ 
            background: 'var(--card)', 
            borderColor: 'var(--border)'
          }}
        >
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
            style={{ background: 'rgba(34, 211, 238, 0.1)' }}
          >
            <BarChart3 className="w-6 h-6" style={{ color: '#22d3ee' }} />
          </div>
          <h3 className="text-xl mb-2" style={{ color: 'var(--foreground)' }}>Advanced Backtesting</h3>
          <p style={{ color: 'var(--muted-foreground)' }}>
            Test strategies with historical and real-time data. Visualize ROE and performance metrics on interactive dashboards.
          </p>
          {/* Icon below description */}
          <div className="mt-4 flex justify-center">
            <Shield className="w-5 h-5" style={{ color: 'var(--muted-foreground)' }} />
          </div>
        </Card>

        <Card 
          className="p-6" 
          style={{ 
            background: 'var(--card)', 
            borderColor: 'var(--border)'
          }}
        >
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
            style={{ background: 'rgba(34, 211, 238, 0.1)' }}
          >
            <Shield className="w-6 h-6" style={{ color: '#22d3ee' }} />
          </div>
          <h3 className="text-xl mb-2" style={{ color: 'var(--foreground)' }}>Exchange Integration</h3>
          <p style={{ color: 'var(--muted-foreground)' }}>
            Connect seamlessly with major centralized exchanges to execute your trading strategies in real-time.
          </p>
        </Card>
      </div>

    </div>
  );
}
