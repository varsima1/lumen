import { TextField } from '@lumen/ui/components/Field';

const CODE = { required: 'required', pattern: { value: /^\s*\d{3}\s*\d{3}\s*$/, message: 'invalid_code' } };

/** Six digits from an authenticator application. */
export function CodeField({ form, name = 'code', ...props }) {
  return (
    <TextField
      {...props}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={8}
      placeholder="000000"
      inputClassName="type-figure h-14 max-w-56 text-2xl tracking-[0.2em]"
      error={form.formState.errors[name]?.message}
      {...form.register(name, CODE)}
    />
  );
}
