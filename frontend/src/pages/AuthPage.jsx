import { apiUrl } from '../api';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { setStoredAuth } from '../auth';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch(apiUrl(`/api/auth/${isSignup ? 'register' : 'login'}/`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Authentication failed');
      } else {
        setStoredAuth(data);
        const redirect = params.get('redirect') || '';
        const route = redirect.split(/[?#]/, 1)[0];
        const allowed = ['/','/fleet','/compare','/studio','/studio/road','/profile','/reservations'].includes(route)
          || /^\/(?:booking\/\d+|fleet\/[a-z0-9-]+|(?:verify|console)\/[a-f0-9-]+)$/.test(route)
          || (route === '/admin' && data.user?.is_admin);
        navigate(allowed ? redirect : '/fleet', { replace: true });
      }
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title">{isSignup ? 'Create an account' : 'Log in'}</h1>
        <p>{isSignup ? 'Use your account to reserve a car and manage your trips.' : 'Access your reservations and book your next car.'}</p>

        <form onSubmit={handleSubmit} className="rental-form">
          {isSignup && (
            <>
              <label htmlFor="auth-name">Full name
                <input id="auth-name" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} />
              </label>
              <label htmlFor="auth-phone">Phone number
                <input id="auth-phone" type="tel" autoComplete="tel" required value={phone} onChange={e => setPhone(e.target.value)} />
              </label>
            </>
          )}
          <label htmlFor="auth-email">Email address
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <div className="rental-field">
            <label htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'}
              required minLength={isSignup ? 6 : undefined} aria-describedby={isSignup ? 'password-hint' : undefined}
              value={password} onChange={e => setPassword(e.target.value)} />
            {isSignup && <small id="password-hint">Use at least 6 characters.</small>}
          </div>

          {error && <p className="rental-error" role="alert">{error}</p>}
          <button type="submit" className="rental-primary" disabled={loading}>
            {loading ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to AeroDrive?'}{' '}
          <Link to={(isSignup ? '/login' : '/signup') + (params.size ? '?' + params : '')}>{isSignup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </section>
    </div>
  );
}
