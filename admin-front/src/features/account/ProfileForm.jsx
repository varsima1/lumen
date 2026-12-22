import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { useToast } from '@lumen/ui/components/Toast';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { useSession, useSessionActions } from '@/features/session/useSession.js';

export function ProfileForm() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useSession();
  const { updateProfile } = useSessionActions();
  const form = useForm({ values: { name: user.name, phone: user.phone ?? '' } });
  const { errors, isDirty } = form.formState;
  const submit = useSubmit(form, updateProfile, () => toast.success(t('common.saved')));
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormError form={form} />
      <TextField
        label={t('form.name')}
        required
        autoComplete="name"
        error={errors.name?.message}
        {...form.register('name', rules.name)}
      />
      <TextField
        label={t('form.phone')}
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...form.register('phone', rules.optionalPhone)}
      />
      <Button type="submit" variant="dark" busy={updateProfile.isPending} disabled={!isDirty}>
        {t('common.save')}
      </Button>
    </form>
  );
}
