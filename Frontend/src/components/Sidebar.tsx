'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, TrendingUp, Target, BarChart3, Activity, Link2, Home } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const active = (p: string) => pathname === p || pathname.startsWith(p);

  const navItems = [
    { href: '/', label: 'Overview', icon: Home },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/strategy', label: 'Strategy', icon: Target },
    { href: '/backtest', label: 'Backtest', icon: BarChart3 },
    { href: '/performance', label: 'Performance', icon: TrendingUp },
    { href: '/login', label: 'Exchange', icon: Link2 },
  ];

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <span className="brand-badge" /> 
        <span>AlgoCrypto</span>
      </Link>
      <nav className="side-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = active(item.href);
          return (
            <Link 
              key={item.href}
              className={`side-link ${isActive ? 'active' : ''}`} 
              href={item.href}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
