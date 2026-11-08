import { Field } from './Field';

export function Textarea({ label, error, hint, required, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(id) => <textarea id={id} className={`input min-h-[110px] ${error ? 'input-error' : ''}`} aria-invalid={Boolean(error)} required={required} {...props} />}
    </Field>
  );
}
