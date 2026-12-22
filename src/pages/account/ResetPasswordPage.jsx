import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { useSite } from '../../contexts/SiteContext.jsx';
import { ResetPasswordForm } from '../../features/authentication/PasswordForms.jsx';
import { AuthLayout } from '../../features/authentication/AuthLayout.jsx';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const [params] = useSearchParams();
  return (
    <AuthLayout title={t('auth.newPassword')}>
      <ResetPasswordForm token={params.get('token')}>
        <Button to={to('/account/login')}>{t('auth.signIn')}</Button>
      </ResetPasswordForm>
    </AuthLayout>
  );
}
