import { useId } from 'react';

export function Field({ label, error, hint, required, children, className = '' }) {
  const id = useId();
  const child = typeof children === 'function' ? children(id) : children;
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="label">{label}{required && <span className="text-accent"> *</span>}</label>}
      {child}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-accent" role="alert">{error}</p>}
    </div>
  );
}
