import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';
import { LoginForm } from '../../features/authentication/AuthForms.jsx';
import { AuthLayout } from '../../features/authentication/AuthLayout.jsx';

export default function LoginPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const navigate = useNavigate();
  const link =
    'inline-flex min-h-11 items-center font-medium underline decoration-brand-ink decoration-2 underline-offset-[0.35em]';
  return (
    <AuthLayout title={t('auth.signIn')} text={t('auth.optional')}>
      <LoginForm onSuccess={() => navigate(to('/account'))} />
      <p className="mt-5 flex flex-wrap justify-between gap-3">
        <Link to={to('/account/register')} className={link}>
          {t('auth.createAccount')}
        </Link>
        <Link to={to('/account/forgot-password')} className={link}>
          {t('auth.forgot')}
        </Link>
      </p>
    </AuthLayout>
  );
}
