import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@lumen/shared-utils/api';
import { applyServerErrors, rules } from '@lumen/shared-utils/forms';
import { Button } from '@lumen/ui/components/button';
import { TextArea } from '@lumen/ui/components/Field';
import { useToast } from '@lumen/ui/components/Toast';
import { useSite } from '../../contexts/SiteContext.jsx';
import { activeVehicleStore } from '../vehicles/garage.js';
import { ContactFields } from './ContactFields.jsx';
import { RequestSuccess } from './RequestSuccess.jsx';
import { useContactDefaults } from './useContactDefaults.js';
import { VehicleNote, vehiclePayload } from './VehicleNote.jsx';

/** A component of its own, so that it registers after the contact fields: errors are focused in that order. */
function MessageField({ form, required }) {
  const { t } = useTranslation();
  return (
    <TextArea
      label={t('form.message')}
      required={required}
      rows={4}
      maxLength={3000}
      error={form.formState.errors.message?.message}
      {...form.register('message', required ? rules.required : {})}
    />
  );
}

/**
 * Inquiry, consultation or contact message (`type`). No payment is ever collected. With `onSent` the owner
 * shows the confirmation, otherwise the form is replaced by one.
 */
export function RequestForm({
  type,
  items = [],
  message = '',
  withVehicle = type !== 'contact',
  onSent,
  submitLabel,
}) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const toast = useToast();
  const vehicle = activeVehicleStore.use();
  const form = useForm({ defaultValues: { name: '', phone: '', email: '', message, website: '' } });
  useContactDefaults(form);
  const { mutate, data, isPending } = useMutation({
    mutationFn: (values) =>
      api.post('/inquiries', {
        ...values,
        type,
        items,
        lang,
        ...(withVehicle && { vehicle: vehiclePayload(vehicle) }),
      }),
    onSuccess: (result) => onSent?.(result),
    onError: (error) => {
      const text = applyServerErrors(error, form, t);
      if (text) toast.error(text);
    },
  });

  if (data && !onSent) return <RequestSuccess number={data.number} text={t('request.sentText')} />;
  return (
    <form
      onSubmit={form.handleSubmit((values) => !isPending && mutate(values))}
      className="relative space-y-5"
      noValidate
    >
      {withVehicle && <VehicleNote />}
      <ContactFields form={form} withEmail />
      <MessageField form={form} required={type !== 'inquiry'} />
      <div>
        <Button type="submit" size="lg" busy={isPending} className="w-full">
          {submitLabel ?? t('form.send')}
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">{t('request.noPayment')}</p>
      </div>
    </form>
  );
}
