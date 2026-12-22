/** Forms that set a new password. */
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@lumen/shared-utils/api';
import { rules } from '@lumen/shared-utils/forms';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { useToast } from '@lumen/ui/components/Toast';
import { FormError, useSubmit } from './submit.jsx';

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const mutation = useMutation({ mutationFn: (values) => api.post('/auth/forgot-password', values) });
  const form = useForm({ defaultValues: { email: '' } });
  const submit = useSubmit(form, mutation);
  if (mutation.isSuccess) return <p role="status">{t('auth.resetSent')}</p>;
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('form.email')}
        required
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register('email', rules.email)}
      />
      <Button type="submit" size="lg" className="w-full" busy={mutation.isPending}>
        {t('auth.sendReset')}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token, children }) {
  const { t } = useTranslation();
  const mutation = useMutation({
    mutationFn: (values) => api.post('/auth/reset-password', { ...values, token }),
  });
  const form = useForm({ defaultValues: { password: '' } });
  const submit = useSubmit(form, mutation);
  if (!token) return <p role="alert">{t('errors.reset_link_invalid')}</p>;
  if (mutation.isSuccess)
    return (
      <div role="status" className="space-y-5">
        <p>{t('auth.resetDone')}</p>
        {children}
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('auth.newPassword')}
        required
        type="password"
        autoComplete="new-password"
        hint={t('auth.passwordHint')}
        error={form.formState.errors.password?.message}
        {...form.register('password', rules.password)}
      />
      <Button type="submit" size="lg" className="w-full" busy={mutation.isPending}>
        {t('auth.savePassword')}
      </Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const { t } = useTranslation();
  const toast = useToast();
  const mutation = useMutation({ mutationFn: (values) => api.post('/auth/change-password', values) });
  const form = useForm({ defaultValues: { currentPassword: '', password: '' } });
  const { errors } = form.formState;
  const submit = useSubmit(form, mutation, () => {
    form.reset();
    toast.success(t('auth.passwordChanged'));
  });
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('auth.currentPassword')}
        required
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register('currentPassword', rules.required)}
      />
      <TextField
        label={t('auth.newPassword')}
        required
        type="password"
        autoComplete="new-password"
        hint={t('auth.passwordHint')}
        error={errors.password?.message}
        {...form.register('password', rules.password)}
      />
      <Button type="submit" variant="dark" busy={mutation.isPending}>
        {t('auth.savePassword')}
      </Button>
    </form>
  );
}
