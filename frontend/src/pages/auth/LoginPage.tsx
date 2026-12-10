import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { getErrorMessage } from '../../api/apiError';
import ErrorMessage from '../../components/ErrorMessage';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/useAuth';
import '../../styles/ui.css';

interface LocationState {
  from?: { pathname: string };
  registered?: boolean;
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname ?? '/books';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const validationErrors: typeof fieldErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) validationErrors.email = 'Enter a valid email.';
    if (!password) validationErrors.password = 'Enter your password.';
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page login-page">
      <section className="login-visual" aria-label="Library illustration">
        <img src="/library-login.svg" alt="Illustrated library with bookshelves and a reading area" />
        <div className="login-visual-caption">
          <span>YOUR CAMPUS LIBRARY</span>
          <h2>A world of stories, waiting for you.</h2>
          <p>Find your next favorite book and make every visit count.</p>
        </div>
      </section>
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="login-heading">
          <span className="login-mark" aria-hidden="true">L</span>
          <div>
            <p className="login-eyebrow">WELCOME BACK</p>
            <h1>Log in</h1>
          </div>
        </div>
        <p className="login-intro">Sign in to explore your library.</p>
        {state?.registered && <p className="notice">Account created. Please log in.</p>}
        {error && <ErrorMessage message={error} />}
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setFieldErrors((current) => ({ ...current, email: undefined }));
          }}
          error={fieldErrors.email}
          required
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setFieldErrors((current) => ({ ...current, password: undefined }));
          }}
          error={fieldErrors.password}
          required
        />
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
        <p className="auth-switch">
          No account yet? <Link to="/register">Register</Link>
        </p>
      </form>
    </main>
  );
}
