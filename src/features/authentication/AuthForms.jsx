/** Sign-in and registration of customers. */
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { rules } from '@lumen/shared-utils/forms';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { FormError, useSubmit } from './submit.jsx';
import { useAuthActions } from './useSession.js';

export function LoginForm({ onSuccess }) {
  const { t } = useTranslation();
  const { signIn } = useAuthActions();
  const form = useForm({ defaultValues: { email: '', password: '' } });
  const { errors } = form.formState;
  const submit = useSubmit(form, signIn, onSuccess);
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('form.email')}
        required
        type="email"
        autoComplete="username"
        error={errors.email?.message}
        {...form.register('email', rules.email)}
      />
      <TextField
        label={t('auth.password')}
        required
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register('password', rules.required)}
      />
      <Button type="submit" size="lg" className="w-full" busy={signIn.isPending}>
        {t('auth.signIn')}
      </Button>
    </form>
  );
}

export function RegisterForm({ onSuccess }) {
  const { t } = useTranslation();
  const { register } = useAuthActions();
  const form = useForm({ defaultValues: { name: '', email: '', phone: '', password: '', website: '' } });
  const { errors } = form.formState;
  return (
    <form onSubmit={useSubmit(form, register, onSuccess)} className="relative space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('form.name')}
        required
        autoComplete="name"
        error={errors.name?.message}
        {...form.register('name', rules.name)}
      />
      <TextField
        label={t('form.email')}
        required
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register('email', rules.email)}
      />
      <TextField
        label={t('form.phone')}
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...form.register('phone', rules.optionalPhone)}
      />
      <TextField
        label={t('auth.password')}
        required
        type="password"
        autoComplete="new-password"
        hint={t('auth.passwordHint')}
        error={errors.password?.message}
        {...form.register('password', rules.password)}
      />
      <div className="absolute -left-[9999px]" aria-hidden>
        <input tabIndex={-1} autoComplete="off" {...form.register('website')} />
      </div>
      <Button type="submit" size="lg" className="w-full" busy={register.isPending}>
        {t('auth.register')}
      </Button>
    </form>
  );
}
