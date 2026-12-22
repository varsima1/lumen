import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { useToast } from '@lumen/ui/components/Toast';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { useSessionActions } from '@/features/session/useSession.js';
import { AuthHeading } from './AuthHeading.jsx';
import { CodeField } from './CodeField.jsx';

function StepForm({ name, children }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { verify, signedOut } = useSessionActions();
  const form = useForm({ defaultValues: { [name]: '' } });
  const submit = useSubmit(form, {
    mutate: (values, { onError, ...options }) =>
      verify.mutate(values, {
        ...options,
        onError(error) {
          // The server closed the session after repeated wrong codes: back to the password.
          if (error.status !== 401) return onError(error);
          toast.error(t('admin.mfa.tooManyFailures'));
          return signedOut();
        },
      }),
  });
  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <FormError form={form} />
      {children(form)}
      <Button type="submit" size="lg" busy={verify.isPending}>
        {t('admin.mfa.confirm')}
      </Button>
    </form>
  );
}

/** Second step of the sign-in: a code from the application, or a recovery code when the phone is lost. */
export function VerifyForm() {
  const { t } = useTranslation();
  const { signOut } = useSessionActions();
  const [recovery, setRecovery] = useState(false);
  return (
    <>
      <AuthHeading
        key={String(recovery)}
        takeFocus
        title={t(recovery ? 'admin.mfa.recoveryTitle' : 'admin.mfa.verifyTitle')}
        text={t(recovery ? 'admin.mfa.recoveryText' : 'admin.mfa.verifyText')}
      />
      {recovery ? (
        <StepForm key="recovery" name="recoveryCode">
          {(form) => (
            <TextField
              label={t('admin.mfa.recoveryCode')}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="XXXXX-XXXXX"
              inputClassName="type-figure h-14 text-xl tracking-wider"
              error={form.formState.errors.recoveryCode?.message}
              {...form.register('recoveryCode', rules.required)}
            />
          )}
        </StepForm>
      ) : (
        <StepForm key="code" name="code">
          {(form) => <CodeField form={form} label={t('admin.mfa.code')} />}
        </StepForm>
      )}
      <div className="mt-6 flex flex-wrap gap-x-6 border-t border-border pt-3">
        <Button variant="link" onClick={() => setRecovery(!recovery)}>
          {t(recovery ? 'admin.mfa.useApp' : 'admin.mfa.useRecovery')}
        </Button>
        <Button variant="link" busy={signOut.isPending} onClick={() => signOut.mutate()}>
          {t('admin.mfa.otherAccount')}
        </Button>
      </div>
    </>
  );
}
