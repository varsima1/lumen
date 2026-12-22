import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { formatDate, formatPrice, formatTime } from '@lumen/shared-utils/format';
import { rules } from '@lumen/shared-utils/forms';
import { StatusBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { TextField } from '@lumen/ui/components/Field';
import { SkeletonList } from '@lumen/ui/components/Skeletons';
import { useToast } from '@lumen/ui/components/Toast';
import { Seo } from '../../components/common/Seo.jsx';
import { PageHeading } from '../../components/layout/PageHeading.jsx';
import { useSite } from '../../contexts/SiteContext.jsx';
import { ChangePasswordForm } from '../../features/authentication/PasswordForms.jsx';
import { FormError, useSubmit } from '../../features/authentication/submit.jsx';
import { useAuthActions, useSession } from '../../features/authentication/useSession.js';
import { activityQuery } from '../../services/queries.js';

const STATUS_TONES = {
  confirmed: 'ok',
  completed: 'ok',
  new: 'accent',
  pending: 'warn',
  contacted: 'accent',
  rejected: 'bad',
  cancelled: 'neutral',
  no_show: 'neutral',
};

/** One ruled part of the account page. */
const Part = ({ title, children }) => (
  <section>
    <h2 className="type-item mb-4 text-xl">{title}</h2>
    {children}
  </section>
);

function ProfileForm({ user }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { updateProfile } = useAuthActions();
  const form = useForm({ defaultValues: { name: user.name, phone: user.phone } });
  const { errors } = form.formState;
  return (
    <form
      onSubmit={useSubmit(form, updateProfile, () => toast.success(t('common.saved')))}
      className="space-y-5"
      noValidate
    >
      <FormError form={form} />
      <p className="text-muted-foreground">{user.email}</p>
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
      <Button type="submit" variant="dark" busy={updateProfile.isPending}>
        {t('common.save')}
      </Button>
    </form>
  );
}

function ActivityList({ items, empty, children }) {
  const { t } = useTranslation();
  if (!items.length) return <p className="border-t border-border py-4 text-muted-foreground">{empty}</p>;
  return (
    <ul className="border-b border-border">
      {items.map((item) => (
        <li
          key={item._id ?? item.number}
          className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t border-border py-4"
        >
          <div className="min-w-0">{children(item)}</div>
          <StatusBadge tone={STATUS_TONES[item.status]}>{t(`status.${item.status}`)}</StatusBadge>
        </li>
      ))}
    </ul>
  );
}

const Details = ({ values }) => (
  <p className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
    {values.filter(Boolean).map((value) => (
      <span key={value}>{value}</span>
    ))}
  </p>
);

function Activity() {
  const { t } = useTranslation();
  const { lang, pick } = useSite();
  const { data, isError, refetch } = useQuery(activityQuery());
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data) return <SkeletonList count={4} />;
  return (
    <>
      <Part title={t('account.bookings')}>
        <ActivityList items={data.bookings} empty={t('account.noBookings')}>
          {(item) => (
            <>
              <p className="font-semibold">{item.serviceName}</p>
              <Details values={[formatDate(item.date, lang), formatTime(item.startMinute), item.number]} />
            </>
          )}
        </ActivityList>
      </Part>
      <Part title={t('account.inquiries')}>
        <ActivityList items={data.inquiries} empty={t('account.noInquiries')}>
          {(item) => (
            <>
              <p className="font-semibold">{item.number}</p>
              {item.items.length > 0 && (
                <p>{item.items.map(({ name, quantity }) => `${pick(name)} × ${quantity}`).join(', ')}</p>
              )}
              <Details
                values={[
                  formatDate(item.createdAt, lang),
                  item.estimatedTotalTetri > 0 && formatPrice(item.estimatedTotalTetri),
                ]}
              />
            </>
          )}
        </ActivityList>
      </Part>
    </>
  );
}

export default function AccountPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const { user, isPending } = useSession();
  const { signOut } = useAuthActions();
  return (
    <div className="container-site pb-16 lg:pb-28">
      <Seo title={t('account.title')} noindex />
      <PageHeading title={t('account.title')} text={user ? user.name : t('auth.optional')}>
        {user && (
          <div className="-ml-5 flex flex-wrap">
            <Button variant="ghost" onClick={() => signOut.mutate()}>
              {t('auth.signOut')}
            </Button>
            <Button variant="ghost" onClick={() => signOut.mutate({ everywhere: true })}>
              {t('auth.signOutAll')}
            </Button>
          </div>
        )}
      </PageHeading>
      {isPending && <SkeletonList count={4} />}
      {!isPending && !user && (
        <div className="flex flex-wrap gap-3 border-t border-border pt-8">
          <Button to={to('/account/login')}>{t('auth.signIn')}</Button>
          <Button variant="outline" to={to('/account/register')}>
            {t('auth.createAccount')}
          </Button>
        </div>
      )}
      {user && (
        <div className="grid items-start gap-x-10 gap-y-14 lg:grid-cols-12">
          <div className="space-y-14 lg:col-span-7">
            <Activity />
          </div>
          <div className="space-y-14 lg:col-span-4 lg:col-start-9">
            <Part title={t('account.profile')}>
              <ProfileForm key={user._id ?? user.id} user={user} />
            </Part>
            <Part title={t('auth.changePassword')}>
              <ChangePasswordForm />
            </Part>
          </div>
        </div>
      )}
    </div>
  );
}
