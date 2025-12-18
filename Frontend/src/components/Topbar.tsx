'use client';

import { useAuth } from '../contexts/AuthContext';
import Link from 'next/link';
import { Search, Bell, User, LogOut } from 'lucide-react';

export default function Topbar() {
  const { isAuthenticated, logout, user } = useAuth();
  
  return (
    <div className="topbar">
      <div style={{ position: 'relative', flex: '1', maxWidth: '400px' }}>
        <Search 
          size={18} 
          style={{ 
            position: 'absolute', 
            left: '12px', 
            top: '50%', 
            transform: 'translateY(-50%)',
            color: 'var(--muted-foreground)',
            pointerEvents: 'none'
          }} 
        />
        <input 
          className="search" 
          placeholder="Search strategies, symbols..." 
          style={{ paddingLeft: '40px' }}
        />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button 
          className="btn secondary" 
          style={{ 
            padding: '8px', 
            minWidth: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="Notifications"
        >
          <Bell size={18} />
        </button>
        {isAuthenticated ? (
          <>
            {user?.email && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.05)',
                fontSize: '14px'
              }}>
                <User size={16} />
                <span style={{ color: 'var(--muted-foreground)' }}>{user.email}</span>
              </div>
            )}
            <button 
              className="btn secondary" 
              onClick={logout}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </>
        ) : (
          <Link href="/auth">
            <button className="btn" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={16} />
              <span>Login</span>
            </button>
          </Link>
        )}
      </div>
    </div>
  );
}
