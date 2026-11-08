import { Field } from './Field';

export function Input({ label, error, hint, required, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(id) => <input id={id} className={`input ${error ? 'input-error' : ''}`} aria-invalid={Boolean(error)} required={required} {...props} />}
    </Field>
  );
}
