import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { api } from '@lumen/shared-utils/api';
import { applyServerErrors, rules } from '@lumen/shared-utils/forms';
import { formatDate, formatTime, todayIso } from '@lumen/shared-utils/format';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { Calendar } from '@lumen/ui/components/Calendar';
import { TextArea } from '@lumen/ui/components/Field';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useToast } from '@lumen/ui/components/Toast';
import { useSite } from '../../contexts/SiteContext.jsx';
import { ContactFields } from '../requests/ContactFields.jsx';
import { RequestSuccess } from '../requests/RequestSuccess.jsx';
import { useContactDefaults } from '../requests/useContactDefaults.js';
import { VehicleNote, vehiclePayload } from '../requests/VehicleNote.jsx';
import { activeVehicleStore } from '../vehicles/garage.js';
import { BookingSummary, BookingSummaryBar } from './BookingSummary.jsx';
import { closedDaysOf, isoDate, minuteOf } from './schedule.js';
import { ServicePicker } from './ServicePicker.jsx';
import { SlotPicker } from './SlotPicker.jsx';

function Step({ number, title, children }) {
  return (
    <section className="grid gap-x-8 gap-y-5 border-t border-foreground/80 pt-6 pb-14 sm:grid-cols-[3rem_1fr]">
      <span className="type-figure text-2xl text-muted-foreground max-sm:hidden" aria-hidden>
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="mb-6 text-2xl font-semibold">{title}</h2>
        {children}
      </div>
    </section>
  );
}

function Confirmation({ booking, service }) {
  const { t } = useTranslation();
  const { to, lang, pick } = useSite();
  return (
    <RequestSuccess
      number={booking.number}

      text={t('booking.sentText')}
      className="max-w-3xl border-t border-foreground/80 pt-10"
    >
      <p className="text-2xl leading-snug font-semibold">
        {service && pick(service.name)}
        <span className="block tabular-nums">
          {formatDate(booking.date, lang)}, {formatTime(booking.startMinute)}
        </span>
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="dark" size="lg" to={to('/')}>
          {t('booking.toHome')}
        </Button>
        <Button variant="outline" size="lg" to={to('/contact')}>
          {t('contact.title')}
        </Button>
      </div>
    </RequestSuccess>
  );
}

/** Values another page may hand over in the address: `?service=&date=&time=` (minute of the day). */
function valuesFrom(params, services) {
  const service = services.find(({ _id }) => _id === params.get('service'))?._id ?? null;
  const date = service ? isoDate(params.get('date')) : '';
  return { service, date, startMinute: date ? minuteOf(params.get('time')) : null };
}

export function BookingForm({ services }) {
  const { t } = useTranslation();
  const { lang, settings } = useSite();
  const toast = useToast();
  const client = useQueryClient();
  const hydrated = useHydrated();
  const vehicle = activeVehicleStore.use();
  const whenRef = useRef(null);
  const [params] = useSearchParams();
  const form = useForm({
    defaultValues: { ...valuesFrom(params, services), name: '', phone: '', message: '', website: '' },
  });
  const { control, formState, setValue } = form;
  const { errors } = formState;
  const [serviceId, date, startMinute] = useWatch({ control, name: ['service', 'date', 'startMinute'] });
  const service = services.find(({ _id }) => _id === serviceId);
  useContactDefaults(form);
  const { mutate, data, isPending } = useMutation({
    mutationFn: (values) => api.post('/bookings', { ...values, lang, vehicle: vehiclePayload(vehicle) }),
    onError: (error) => {
      if (error.code === 'slot_unavailable') {
        setValue('startMinute', null);
        client.invalidateQueries({ queryKey: ['availability'] });
        whenRef.current?.scrollIntoView({ block: 'center' });
      }
      const text = applyServerErrors(error, form, t);
      if (text) toast.error(text);
    },
  });

  if (data) return <Confirmation booking={data} service={service} />;
  const visit = { service, date, startMinute };
  return (
    <form
      onSubmit={form.handleSubmit((values) => !isPending && mutate(values))}
      className="relative grid gap-x-16 lg:grid-cols-12"
      noValidate
    >
      <div className="min-w-0 lg:col-span-8">
        <Step number={1} title={t('booking.chooseService')}>
          <Controller
            control={control}
            name="service"
            rules={rules.required}
            render={({ field }) => (
              <ServicePicker
                ref={field.ref}
                services={services}
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  setValue('startMinute', null);
                }}
                error={errors.service?.message}
              />
            )}
          />
        </Step>
        <Step number={2} title={t('booking.chooseTime')}>
          <div ref={whenRef} className="grid gap-x-12 gap-y-8 md:grid-cols-[21rem_1fr]">
            <Controller
              control={control}
              name="date"
              rules={rules.required}
              render={({ field }) => (
                <div>
                  <div
                    ref={field.ref}
                    tabIndex={-1}
                    role="group"
                    aria-label={t('booking.date')}
                    className="outline-none"
                  >
                    {hydrated ? (
                      <Calendar
                        value={field.value}
                        onChange={(iso) => {
                          field.onChange(iso);
                          setValue('startMinute', null);
                        }}
                        min={todayIso()}
                        max={todayIso(settings.booking.maxDaysAhead)}
                        {...closedDaysOf(settings.booking)}
                        className="-mx-1 p-0"
                      />
                    ) : (
                      <Skeleton className="h-90" />
                    )}
                  </div>
                  {errors.date && (
                    <p className="mt-3 font-medium text-destructive">{t(`errors.${errors.date.message}`)}</p>
                  )}
                </div>
              )}
            />
            <Controller
              control={control}
              name="startMinute"
              rules={{ validate: (value) => value !== null || 'required' }}
              render={({ field }) => (
                <SlotPicker
                  ref={field.ref}
                  service={serviceId}
                  date={date}
                  value={field.value}
                  onChange={field.onChange}
                  error={date ? errors.startMinute?.message : undefined}
                />
              )}
            />
          </div>
        </Step>
        <Step number={3} title={t('booking.contact')}>
          <VehicleNote className="mb-7" />
          <div className="grid gap-5 sm:grid-cols-2">
            <ContactFields form={form} />
          </div>
          <TextArea
            label={t('booking.comment')}
            rows={3}
            maxLength={2000}
            className="mt-5"
            {...form.register('message')}
          />
          <Button type="submit" size="lg" busy={isPending} className="mt-7 max-sm:w-full">
            {t('booking.submit')}
          </Button>
          <p className="mt-3 max-w-[60ch] text-muted-foreground">{t('booking.notConfirmed')}</p>
        </Step>
      </div>
      <aside className="max-lg:hidden lg:col-span-4">
        <div className="sticky top-[calc(var(--header-height)+1.5rem)]">
          <BookingSummary {...visit} />
        </div>
      </aside>
      <BookingSummaryBar {...visit} />
    </form>
  );
}
