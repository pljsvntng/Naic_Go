export const PASSWORD_HINT = 'At least 8 characters with uppercase, lowercase and a number.';

export function validateRegistration(v) {
  const e = {};
  if (!v.full_name || v.full_name.trim().length < 2) e.full_name = 'Enter your name.';
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(v.username)) e.username = 'Use 3–40 letters, numbers, dots, dashes or underscores.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) e.email = 'Enter a valid email address.';
  if (!(v.password.length >= 8 && /[a-z]/.test(v.password) && /[A-Z]/.test(v.password) && /\d/.test(v.password))) e.password = PASSWORD_HINT;
  if (v.password !== v.confirm_password) e.confirm_password = 'Passwords do not match.';
  if (!v.accept_terms) e.accept_terms = 'You must accept the Terms and Privacy Notice.';
  return e;
}
