import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { api } from '@lumen/shared-utils/api';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { PasswordField } from '@/components/PasswordField.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { AuthHeading } from '@/features/auth/AuthHeading.jsx';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token'));
  // The single-use token must not stay in the address bar or in the browser history.
  useEffect(() => {
    if (params.has('token')) setParams({}, { replace: true });
  }, [params, setParams]);

  const reset = useMutation({ mutationFn: ({ password }) => api.post('/auth/reset-password', { token, password }) });
  const form = useForm({ defaultValues: { password: '', repeat: '' } });
  const { errors } = form.formState;
  const submit = useSubmit(form, reset);

  if (!token || reset.isSuccess)
    return (
      <>
        <AuthHeading
          takeFocus={reset.isSuccess}
          title={t(token ? 'auth.passwordChanged' : 'admin.login.linkTitle')}
          text={t(token ? 'auth.resetDone' : 'errors.reset_link_invalid')}
        />
        <Button to={token ? '/login' : '/forgot-password'} size="lg" className="self-start">
          {t(token ? 'auth.signIn' : 'admin.login.newLink')}
        </Button>
      </>
    );
  return (
    <>
      <AuthHeading title={t('auth.newPassword')} text={t('auth.passwordHint')} />
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormError form={form} />
        <PasswordField
          label={t('auth.newPassword')}
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register('password', rules.password)}
        />
        <PasswordField
          label={t('admin.login.repeat')}
          autoComplete="new-password"
          error={errors.repeat?.message}
          {...form.register('repeat', {
            validate: (value, { password }) => value === password || 'passwords_differ',
          })}
        />
        <Button type="submit" size="lg" busy={reset.isPending}>
          {t('auth.savePassword')}
        </Button>
      </form>
    </>
  );
}
