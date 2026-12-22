import { useTranslation } from 'react-i18next';
import { ForgotPasswordForm } from '../../features/authentication/PasswordForms.jsx';
import { AuthLayout } from '../../features/authentication/AuthLayout.jsx';

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  return (
    <AuthLayout title={t('auth.forgot')} text={t('auth.forgotText')}>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
