import { TrendingUp, User, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function Header() {
  const { isAuthenticated, user, logout } = useAuth();
  const router = useRouter();
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  // Load profile picture and username from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('profilePicture');
      if (stored) {
        setProfilePicture(stored);
      }
      const storedUsername = localStorage.getItem('username');
      if (storedUsername) {
        setUsername(storedUsername);
      }
    }
  }, []);

  // Listen for username updates
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handleUsernameUpdate = (event: CustomEvent) => {
        const newUsername = event.detail?.username;
        if (newUsername) {
          setUsername(newUsername);
        }
      };

      window.addEventListener('usernameUpdated', handleUsernameUpdate as EventListener);
      
      return () => {
        window.removeEventListener('usernameUpdated', handleUsernameUpdate as EventListener);
      };
    }
  }, []);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSignOut = () => {
    logout();
    router.push('/');
  };

  return (
    <header 
      className="border-b backdrop-blur-sm sticky top-0 z-50"
      style={{ 
        borderColor: 'var(--border)', 
        background: 'var(--card)',
        opacity: 0.95
      }}
    >
      <div className="container mx-auto px-4 py-6">
        {/* Top row: Logo and User/Auth */}
        <div className="flex items-center justify-between mb-4">
          <Link 
            href="/"
            className="flex items-center gap-2 cursor-pointer"
          >
            <div 
              className="p-2 rounded-lg"
              style={{ 
                background: 'linear-gradient(135deg, #6c7cff, #22d3ee)'
              }}
            >
              <TrendingUp className="w-6 h-6" style={{ color: 'white' }} />
            </div>
            <span className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>AlgoCrypto</span>
          </Link>
          
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button 
                  className="flex items-center gap-2 transition-colors"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                >
                  <Avatar className="w-8 h-8">
                    {profilePicture ? (
                      <AvatarImage src={profilePicture} alt="Profile" />
                    ) : null}
                    <AvatarFallback 
                      className="text-sm"
                      style={{ 
                        background: 'linear-gradient(135deg, #6c7cff, #22d3ee)',
                        color: 'white'
                      }}
                    >
                      {user.email ? user.email.substring(0, 2).toUpperCase() : 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span>{username || user.email?.split('@')[0] || 'User'}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                style={{ 
                  background: 'var(--card)', 
                  borderColor: 'var(--border)',
                  color: 'var(--foreground)'
                }} 
                align="end"
              >
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator style={{ background: 'var(--border)' }} />
                <DropdownMenuItem 
                  className="cursor-pointer"
                  style={{ 
                    '--hover-bg': 'var(--accent)'
                  } as React.CSSProperties}
                  onClick={() => router.push('/profile')}
                >
                  <User className="w-4 h-4 mr-2" />
                  Profile Settings
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="cursor-pointer"
                  onClick={() => router.push('/dashboard')}
                >
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator style={{ background: 'var(--border)' }} />
                <DropdownMenuItem 
                  className="cursor-pointer"
                  style={{ color: 'var(--destructive)' }}
                  onClick={handleSignOut}
                >
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/auth">
                <Button 
                  variant="outline" 
                  style={{ 
                    borderColor: 'var(--border)', 
                    color: 'var(--foreground)'
                  }}
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/auth">
                <Button 
                  style={{ 
                    background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                    color: 'white'
                  }}
                >
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Navigation links row */}
        <nav className="flex items-center gap-6 mb-3">
          <Link 
            href="/"
            className="transition-colors"
            style={{ color: 'var(--muted-foreground)' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--foreground)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--muted-foreground)'}
          >
            Home
          </Link>
          {isAuthenticated && (
            <>
              
              <Link 
                href="/strategy"
                className="transition-colors"
                style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--foreground)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--muted-foreground)'}
              >
                Strategies
              </Link>
              <Link 
                href="/performance"
                className="transition-colors"
                style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--foreground)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--muted-foreground)'}
              >
                Performance
              </Link>
              <Link 
                href="/login"
                className="transition-colors"
                style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--foreground)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--muted-foreground)'}
              >
                Connect
              </Link>
            </>
          )}
          
        </nav>

        {/* Tagline */}
        <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Intelligent Crypto Trading Platform</p>
      </div>
    </header>
  );
}
