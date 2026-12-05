'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { showErrorAlert, showSuccessToast } from '@/lib/swal';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Sign-in Failed', data.error || 'Invalid username or password.');
        return;
      }
      await showSuccessToast('Signed in successfully');
      router.push('/admin/');
      router.refresh();
    } catch {
      await showErrorAlert('Network Error', 'Unable to connect to the authentication service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mm-login-wrap">
      <div className="mm-login-card">
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <img
            src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png"
            alt="Meat Mechanics"
            style={{ height: '54px', marginBottom: '0.75rem' }}
          />
          <h1 style={{ margin: 0, fontSize: '1.35rem', color: '#fff' }}>Admin Console</h1>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem', color: '#9eb3b3' }}>
            Sign in to manage blogs, pages, dynamic SEO, and global scripts.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mm-field">
            <label htmlFor="admin-user">Username</label>
            <input
              id="admin-user"
              className="mm-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="mm-field">
            <label htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              className="mm-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
            />
          </div>
          <button
            className="mm-btn mm-btn--primary"
            type="submit"
            disabled={loading}
            style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link href="/" style={{ fontSize: '0.82rem', color: '#c9a45c' }}>
            ← Back to Meat Mechanics Website
          </Link>
        </div>
      </div>
    </div>
  );
}
