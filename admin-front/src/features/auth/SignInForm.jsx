import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { PasswordField } from '@/components/PasswordField.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { useSessionActions } from '@/features/session/useSession.js';
import { AuthHeading } from './AuthHeading.jsx';

export function SignInForm() {
  const { t } = useTranslation();
  const { signIn } = useSessionActions();
  const form = useForm({ defaultValues: { email: '', password: '' } });
  const { errors } = form.formState;
  return (
    <>
      <AuthHeading title={t('admin.login.title')} />
      <form noValidate onSubmit={useSubmit(form, signIn)} className="space-y-5">
        <FormError form={form} />
        <TextField
          type="email"
          label={t('form.email')}
          autoComplete="username"
          autoCapitalize="none"
          error={errors.email?.message}
          {...form.register('email', rules.email)}
        />
        <PasswordField
          label={t('auth.password')}
          autoComplete="current-password"
          error={errors.password?.message}
          {...form.register('password', rules.required)}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-1">
          <Button type="submit" size="lg" busy={signIn.isPending}>
            {t('auth.signIn')}
          </Button>
          <Link
            to="/forgot-password"
            className="inline-flex min-h-11 items-center font-medium underline decoration-brand-ink decoration-2 underline-offset-4"
          >
            {t('auth.forgot')}
          </Link>
        </div>
      </form>
    </>
  );
}
