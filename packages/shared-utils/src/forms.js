/** Shared form validation. Messages are error codes translated by the Field component. */
export const rules = {
  required: { required: 'required' },
  name: { required: 'required', maxLength: { value: 120, message: 'too_long' } },
  phone: { required: 'required', pattern: { value: /^\+?[\d\s()-]{6,24}$/, message: 'invalid_phone' } },
  optionalPhone: { pattern: { value: /^\+?[\d\s()-]{6,24}$/, message: 'invalid_phone' } },
  email: { required: 'required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'invalid_email' } },
  optionalEmail: { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'invalid_email' } },
  password: { required: 'required', minLength: { value: 10, message: 'password_too_short' } },
};

/** Shows server-side field errors next to their inputs. Returns the general message, if any remains. */
export function applyServerErrors(error, form, t) {
  const known = Object.keys(form.getValues());
  const fields = Object.entries(error.fields ?? {});
  const matched = fields.filter(([path]) => known.includes(path.split('.')[0]));
  matched.forEach(([path, code], index) =>
    form.setError(path, { message: code }, { shouldFocus: index === 0 }),
  );
  return matched.length ? null : translateError(error, t);
}

export const translateError = (error, t) =>
  t(`errors.${error?.code}`, { defaultValue: t('errors.internal_error') });
