'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';

export default function AuthPage() {
  const { register, login } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const v3SiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY as string | undefined;

  useEffect(() => {
    if (!v3SiteKey) return;
    const id = 'recaptcha-v3-script';
    if (document.getElementById(id)) return;
    const s = document.createElement('script');
    s.id = id;
    s.src = `https://www.google.com/recaptcha/api.js?render=${v3SiteKey}`;
    s.async = true; s.defer = true;
    document.body.appendChild(s);
  }, [v3SiteKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (v3SiteKey && typeof window !== 'undefined' && 'grecaptcha' in window) {
        const action = mode === 'register' ? 'register' : 'login';
        const grecaptcha = (window as { grecaptcha?: { execute: (key: string, options: { action: string }) => Promise<string> } }).grecaptcha;
        if (grecaptcha) {
          const token: string = await grecaptcha.execute(v3SiteKey, { action });
          if (!token) throw new Error('reCAPTCHA failed. Try again');
          // Send token to backend for verification in production
        }
      }
      if (mode === 'register') {
        if (password !== confirm) throw new Error('Passwords do not match');
        await register(email, password);
      } else {
        await login(email, password);
      }
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div style={{ maxWidth: 420, margin: '0 auto' }} className="card padded">
          <h2 style={{ marginTop: 0 }} className="text-foreground">{mode === 'login' ? 'Login' : 'Register'}</h2>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
            <label className="text-foreground">
              Email
              <input 
                className="search" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                placeholder="you@example.com" 
              />
            </label>
            <label className="text-foreground">
              Password
              <input 
                className="search" 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder="••••••••" 
              />
            </label>
            {mode === 'register' && (
              <label className="text-foreground">
                Confirm Password
                <input 
                  className="search" 
                  type="password" 
                  value={confirm} 
                  onChange={e => setConfirm(e.target.value)} 
                  placeholder="••••••••" 
                />
              </label>
            )}
            {error && <div className="text-destructive">{error}</div>}
            <button className="btn" type="submit" disabled={loading}>{loading ? 'Please wait...' : (mode === 'login' ? 'Login' : 'Create account')}</button>
          </form>
          <div className="mt-3 text-muted-foreground">
            {mode === 'login' ? (
              <span>New here? <button className="btn secondary" onClick={() => setMode('register')}>Register</button></span>
            ) : (
              <span>Have an account? <button className="btn secondary" onClick={() => setMode('login')}>Login</button></span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
