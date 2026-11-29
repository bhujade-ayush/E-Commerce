import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import { TextField, PasswordInput, FormError, EMAIL_PATTERN, focusFirstError } from '../components/auth/FormFields.jsx';
import { btn } from '../components/ui/styles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cx } from '../lib/format.js';

const fieldId = (name) => `signup-${name}`;

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'A letter', test: (p) => /[a-z]/i.test(p) },
  { label: 'A number', test: (p) => /\d/.test(p) },
];

function validate(v) {
  const errors = {};
  if (!v.name.trim()) errors.name = 'Enter your name.';
  if (!v.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(v.email.trim())) errors.email = 'Enter a valid email, like name@example.com.';
  if (v.phone && !/^[6-9]\d{9}$/.test(v.phone)) errors.phone = 'Enter a 10-digit mobile number.';
  if (!PASSWORD_RULES.every((r) => r.test(v.password))) errors.password = 'Your password doesn’t meet all the rules below.';
  if (!v.confirm) errors.confirm = 'Re-enter your password.';
  else if (v.confirm !== v.password) errors.confirm = 'The passwords don’t match.';
  if (!v.terms) errors.terms = 'Please accept the terms to continue.';
  return errors;
}

export default function SignupPage() {
  const { signup, isLoggedIn } = useAuth();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoggedIn) return <Navigate to={from} replace />;

  const set = (name) => (e) => {
    let value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (name === 'phone') value = value.replace(/\D/g, '').slice(0, 10);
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
      await signup({ name: values.name, email: values.email.trim(), phone: values.phone, password: values.password });
    } catch (err) {
      setFormError(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  const pwRulesId = `${fieldId('password')}-rules`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="m-0 font-display text-[28px] font-bold tracking-tight">Create your account</h1>
        <p className="m-0 text-[15px] text-muted">Faster checkout, order tracking and 10% off your first order.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />

        <TextField id={fieldId('name')} label="Full name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />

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

        <TextField
          id={fieldId('phone')}
          label="Mobile number"
          optional
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="10-digit number"
          hint="For delivery updates. We won’t share it."
          value={values.phone}
          onChange={set('phone')}
          error={errors.phone}
        />

        <div className="flex flex-col gap-2">
          <TextField id={fieldId('password')} label="Password" error={errors.password}>
            <PasswordInput
              id={fieldId('password')}
              autoComplete="new-password"
              value={values.password}
              onChange={set('password')}
              error={errors.password}
              describedBy={[pwRulesId, errors.password && `${fieldId('password')}-error`].filter(Boolean).join(' ')}
            />
          </TextField>
          <ul id={pwRulesId} aria-label="Password rules" className="m-0 flex list-none flex-col gap-1 p-0 text-[13px]">
            {PASSWORD_RULES.map((r) => {
              const ok = r.test(values.password);
              return (
                <li key={r.label} className={cx('flex items-center gap-2', ok ? 'text-success' : 'text-muted')}>
                  {ok ? (
                    <Icon name="check" size={14} strokeWidth={2.5} />
                  ) : (
                    <span aria-hidden="true" className="mx-[3px] h-2 w-2 rounded-full border border-current" />
                  )}
                  {r.label}
                  <span className="sr-only">{ok ? ' — done' : ' — not yet'}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <TextField id={fieldId('confirm')} label="Confirm password" error={errors.confirm}>
          <PasswordInput
            id={fieldId('confirm')}
            autoComplete="new-password"
            value={values.confirm}
            onChange={set('confirm')}
            error={errors.confirm}
            describedBy={errors.confirm ? `${fieldId('confirm')}-error` : undefined}
          />
        </TextField>

        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed">
            <input
              id={fieldId('terms')}
              type="checkbox"
              checked={values.terms}
              onChange={set('terms')}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? `${fieldId('terms')}-error` : undefined}
              className="m-0 mt-0.5 h-[18px] w-[18px] shrink-0 accent-brand"
            />
            <span>
              I agree to the <a href="#">Terms of use</a> and <a href="#">Privacy policy</a>.
            </span>
          </label>
          {errors.terms && (
            <span id={`${fieldId('terms')}-error`} className="text-[13px] text-sale">
              {errors.terms}
            </span>
          )}
        </div>

        <button type="submit" disabled={submitting} className={cx(btn.primary, 'mt-1 w-full')}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="m-0 border-t border-line pt-5 text-center text-[15px] text-body">
        Already have an account?{' '}
        <Link to="/login" state={{ from }} className="font-semibold">
          Sign in
        </Link>
      </p>
    </div>
  );
}
