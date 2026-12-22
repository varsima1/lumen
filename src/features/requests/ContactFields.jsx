import { useTranslation } from 'react-i18next';
import { rules } from '@lumen/shared-utils/forms';
import { TextField } from '@lumen/ui/components/Field';

/** Name and phone, shared by every public form. `website` is a trap that people never see. */
export function ContactFields({ form, withEmail = false }) {
  const { t } = useTranslation();
  const { register, formState } = form;
  const { errors } = formState;
  return (
    <>
      <TextField
        label={t('form.name')}
        required
        autoComplete="name"
        error={errors.name?.message}
        {...register('name', rules.name)}
      />
      <TextField
        label={t('form.phone')}
        required
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        error={errors.phone?.message}
        {...register('phone', rules.phone)}
      />
      {withEmail && (
        <TextField
          label={t('form.email')}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email', rules.optionalEmail)}
        />
      )}
      <div className="absolute -left-[9999px]" aria-hidden>
        <input tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
    </>
  );
}
