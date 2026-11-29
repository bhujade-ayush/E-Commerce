import { useState } from 'react';
import { input as inputClass, label as labelClass } from '../ui/styles.js';
import { cx } from '../../lib/format.js';

/**
 * Label + input + optional hint + error message, wired up for screen readers.
 * Pass `children` to replace the default <input> (e.g. with <PasswordInput>).
 */
export function TextField({ id, label, error, hint, optional, children, className = '', ...inputProps }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children ?? (
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx(inputClass, error && 'border-sale focus:border-sale focus:ring-sale/20')}
          {...inputProps}
        />
      )}
      {hint && !error && (
        <span id={hintId} className="text-[13px] text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="text-[13px] text-sale">
          {error}
        </span>
      )}
    </div>
  );
}

/** Password input with a Show / Hide button. Use inside <TextField> as its child. */
export function PasswordInput({ id, error, describedBy, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div
      className={cx(
        'flex h-12 items-center rounded-[10px] border bg-white focus-within:ring-2',
        error ? 'border-sale focus-within:ring-sale/20' : 'border-line-strong focus-within:border-brand focus-within:ring-brand/20',
      )}
    >
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="h-full min-w-0 flex-1 rounded-[10px] bg-transparent px-3.5 text-[15px] text-ink outline-none placeholder:text-muted"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="mr-1 h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-surface"
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

/** Red banner for errors that aren't about a single field (e.g. "Incorrect email or password"). */
export function FormError({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-[10px] border border-[#F5C2BE] bg-[#FDECEA] px-4 py-3 text-sm text-sale">
      {message}
    </div>
  );
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Move keyboard focus to the first field with an error, so the user sees what to fix. */
export function focusFirstError(errors, idFor) {
  const first = Object.keys(errors)[0];
  if (first) document.getElementById(idFor(first))?.focus();
}
