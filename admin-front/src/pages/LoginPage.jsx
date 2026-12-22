import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { AuthHeading } from '@/features/auth/AuthHeading.jsx';
import { Enrolment } from '@/features/auth/Enrolment.jsx';
import { RecoveryCodes } from '@/features/auth/RecoveryCodes.jsx';
import { SignInForm } from '@/features/auth/SignInForm.jsx';
import { VerifyForm } from '@/features/auth/VerifyForm.jsx';
import { useSession, useSessionActions } from '@/features/session/useSession.js';

/** Enrolment demanded by the security policy, then the recovery codes before the panel opens. */
function RequiredEnrolment() {
  const { t } = useTranslation();
  const { refresh } = useSessionActions();
  const [codes, setCodes] = useState(null);
  return codes ? (
    <>
      <AuthHeading takeFocus title={t('admin.mfa.codesTitle')} text={t('admin.mfa.codesText')} />
      <RecoveryCodes codes={codes} onDone={refresh} />
    </>
  ) : (
    <>
      <AuthHeading takeFocus title={t('admin.mfa.setupTitle')} text={t('admin.mfa.setupText')} />
      <Enrolment onEnabled={setCodes} />
    </>
  );
}

const STEPS = { password: SignInForm, mfa_verify: VerifyForm, mfa_setup: RequiredEnrolment };

export default function LoginPage() {
  const { state } = useLocation();
  const { step, isPending, isError, account, refetch } = useSession();
  if (isPending) return null;
  if (isError && !account) return <ErrorState onRetry={refetch} />;
  if (step === 'done') return <Navigate to={state?.from ?? '/'} replace />;
  const Step = STEPS[step];
  return <Step />;
}
