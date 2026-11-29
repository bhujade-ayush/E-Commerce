import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { TextField, PasswordInput, FormError, EMAIL_PATTERN, focusFirstError } from '../components/auth/FormFields.jsx';
import { btn } from '../components/ui/styles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cx } from '../lib/format.js';

const fieldId = (name) => `login-${name}`;

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email, like name@example.com.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export default function LoginPage() {
  const { login, isLoggedIn } = useAuth();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [values, setValues] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (or just signed in): go back to where the shopper came from.
  if (isLoggedIn) return <Navigate to={from} replace />;

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusFirstError(errs, fieldId);
      return;
    }
    setSubmitting(true);
    try {
      await login({ ...values, email: values.email.trim() });
      // success: isLoggedIn becomes true and <Navigate> above redirects
    } catch (err) {
      setFormError(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="m-0 font-display text-[28px] font-bold tracking-tight">Welcome back</h1>
        <p className="m-0 text-[15px] text-muted">Sign in to see your orders, wishlist and saved details.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />

        <TextField
          id={fieldId('email')}
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />

        <TextField id={fieldId('password')} label="Password" error={errors.password}>
          <PasswordInput
            id={fieldId('password')}
            autoComplete="current-password"
            value={values.password}
            onChange={set('password')}
            error={errors.password}
            describedBy={errors.password ? `${fieldId('password')}-error` : undefined}
          />
        </TextField>

        <div className="flex items-center justify-between gap-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" checked={values.remember} onChange={set('remember')} className="m-0 h-[18px] w-[18px] accent-brand" />
            Remember me
          </label>
          {/* Point this at a reset-password page once you build one */}
          <a href="#" className="text-sm font-semibold">Forgot password?</a>
        </div>

        <button type="submit" disabled={submitting} className={cx(btn.primary, 'mt-1 w-full')}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="m-0 border-t border-line pt-5 text-center text-[15px] text-body">
        New to Storefront?{' '}
        <Link to="/signup" state={{ from }} className="font-semibold">
          Create an account
        </Link>
      </p>
    </div>
  );
}
