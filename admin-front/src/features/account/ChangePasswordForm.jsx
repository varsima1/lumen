import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { useToast } from '@lumen/ui/components/Toast';
import { api } from '@lumen/shared-utils/api';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { PasswordField } from '@/components/PasswordField.jsx';
import { useSubmit } from '@/components/useSubmit.js';

const EMPTY = { currentPassword: '', password: '' };

export function ChangePasswordForm() {
  const { t } = useTranslation();
  const toast = useToast();
  const change = useMutation({ mutationFn: (values) => api.post('/auth/change-password', values) });
  const form = useForm({ defaultValues: EMPTY });
  const { errors } = form.formState;
  const submit = useSubmit(form, change, () => {
    form.reset(EMPTY);
    toast.success(t('auth.passwordChanged'));
  });
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <PasswordField
        label={t('auth.currentPassword')}
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register('currentPassword', rules.required)}
      />
      <PasswordField
        label={t('auth.newPassword')}
        hint={t('auth.passwordHint')}
        autoComplete="new-password"
        error={errors.password?.message}
        {...form.register('password', rules.password)}
      />
      <Button type="submit" variant="dark" busy={change.isPending}>
        {t('auth.changePassword')}
      </Button>
    </form>
  );
}
