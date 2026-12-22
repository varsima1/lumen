import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { api } from '@lumen/shared-utils/api';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { AuthHeading } from '@/features/auth/AuthHeading.jsx';

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const request = useMutation({ mutationFn: (values) => api.post('/auth/forgot-password', values) });
  const form = useForm({ defaultValues: { email: '' } });
  const submit = useSubmit(form, request);
  if (request.isSuccess)
    return (
      <>
        <AuthHeading takeFocus title={t('admin.login.checkMail')} text={t('auth.resetSent')} />
        <p className="mb-6 text-muted-foreground">{t('admin.login.noMail')}</p>
        <Button to="/login" variant="outline" className="self-start">
          {t('admin.login.back')}
        </Button>
      </>
    );
  return (
    <>
      <AuthHeading title={t('admin.login.forgotTitle')} text={t('auth.forgotText')} />
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormError form={form} />
        <TextField
          type="email"
          label={t('form.email')}
          autoComplete="username"
          error={form.formState.errors.email?.message}
          {...form.register('email', rules.email)}
        />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" busy={request.isPending}>
            {t('auth.sendReset')}
          </Button>
          <Button to="/login" size="lg" variant="ghost">
            {t('admin.login.back')}
          </Button>
        </div>
      </form>
    </>
  );
}
