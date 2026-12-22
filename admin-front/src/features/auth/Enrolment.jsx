import { useMutation, useQuery } from '@tanstack/react-query';
import { CopyIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { api, setCsrfToken } from '@lumen/shared-utils/api';
import { FormError } from '@/components/FormError.jsx';
import { useCopy } from '@/components/useCopy.js';
import { useSubmit } from '@/components/useSubmit.js';
import { CodeField } from './CodeField.jsx';

const grouped = (secret) => secret.match(/.{1,4}/g).join(' ');

/** Every request creates a new secret, so it is asked for once and never refreshed in the background. */
const setupQuery = {
  queryKey: ['session', 'mfa-setup'],
  queryFn: () => api.post('/auth/mfa/setup'),
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
};

function Step({ number, title, children }) {
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
      <span aria-hidden className="type-figure text-lg text-brand-ink">
        {number}
      </span>
      <div>
        <h2 className="type-item">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </li>
  );
}

/** Connects an authenticator application. `onEnabled(recoveryCodes)` runs when the first code is accepted. */
export function Enrolment({ onEnabled }) {
  const { t } = useTranslation();
  const copy = useCopy();
  const { data, isError, refetch } = useQuery(setupQuery);
  const enable = useMutation({ mutationFn: (values) => api.post('/auth/mfa/enable', values) });
  const form = useForm({ defaultValues: { code: '' } });
  const submit = useSubmit(form, enable, ({ recoveryCodes, csrfToken }) => {
    // The server replaced the session, and with it the token every further change needs.
    setCsrfToken(csrfToken);
    onEnabled(recoveryCodes);
  });
  if (isError) return <ErrorState onRetry={refetch} />;
  return (
    <form noValidate onSubmit={submit}>
      <ol className="space-y-7">
        <Step number={1} title={t('admin.mfa.scan')}>
          {data ? (
            <div className="flex flex-wrap items-start gap-5">
              <img
                src={data.qr}
                alt={t('admin.mfa.qrAlt')}
                width={168}
                height={168}
                className="border border-border bg-white"
              />
              <div className="min-w-0 grow basis-40">
                <p className="text-sm text-muted-foreground">{t('admin.mfa.manual')}</p>
                <code className="type-figure mt-1 block font-sans leading-relaxed">{grouped(data.secret)}</code>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => copy(data.secret)}>
                  <CopyIcon aria-hidden />
                  {t('admin.mfa.copyKey')}
                </Button>
              </div>
            </div>
          ) : (
            <Skeleton className="size-42" />
          )}
        </Step>
        <Step number={2} title={t('admin.mfa.enterCode')}>
          <div className="space-y-4">
            <FormError form={form} />
            <CodeField form={form} label={t('admin.mfa.code')} />
            <Button type="submit" size="lg" busy={enable.isPending} disabled={!data}>
              {t('admin.mfa.enable')}
            </Button>
          </div>
        </Step>
      </ol>
    </form>
  );
}
