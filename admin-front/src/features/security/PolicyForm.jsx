import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { SwitchField, TextField } from '@lumen/ui/components/Field';
import { api } from '@lumen/shared-utils/api';
import { FormError } from '@/components/FormError.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { useAdminMutation } from '@/features/useAdmin.js';

const LIMITS = { sessionHours: [1, 168], idleMinutes: [5, 1440], auditRetentionDays: [30, 3650] };
const whole = (min, max) => ({
  required: 'required',
  setValueAs: Number,
  validate: (value) => {
    if (!Number.isInteger(value)) return 'invalid_number';
    if (value < min) return 'too_small';
    return value <= max || 'too_large';
  },
});

/** Rules for signing in to the panel. They apply to every member of staff. */
export function PolicyForm({ policy, canWrite }) {
  const { t } = useTranslation();
  const { mfaEnforcedByEnvironment, ...values } = policy;
  const form = useForm({ values });
  const { errors, isDirty } = form.formState;
  const save = useAdminMutation((changes) => api.put('/admin/security', { ...values, ...changes }), {
    success: t('common.saved'),
    // Shown at the fields or above the form instead of in a toast.
    onError: () => true,
  });
  return (
    <form noValidate onSubmit={useSubmit(form, save)}>
      <fieldset disabled={!canWrite} className="space-y-5">
        <FormError form={form} />
        <SwitchField
          label={t('admin.security.mfaRequired')}
          hint={t(
            mfaEnforcedByEnvironment ? 'admin.security.enforced' : 'admin.security.mfaRequiredText',
          )}
          disabled={mfaEnforcedByEnvironment}
          {...form.register('mfaRequired')}
        />
        {Object.entries(LIMITS).map(([name, limits]) => (
          <TextField
            key={name}
            label={t(`admin.security.${name}`)}
            hint={t(`admin.security.${name}Text`)}
            inputMode="numeric"
            className="max-w-sm"
            inputClassName="type-figure"
            error={errors[name]?.message}
            {...form.register(name, whole(...limits))}
          />
        ))}
        {canWrite && (
          <Button type="submit" busy={save.isPending} disabled={!isDirty}>
            {t('common.save')}
          </Button>
        )}
      </fieldset>
    </form>
  );
}
