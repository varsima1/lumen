import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';
import { RegisterForm } from '../../features/authentication/AuthForms.jsx';
import { AuthLayout } from '../../features/authentication/AuthLayout.jsx';

export default function RegisterPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const navigate = useNavigate();
  return (
    <AuthLayout title={t('auth.createAccount')} text={t('auth.optional')}>
      <RegisterForm onSuccess={() => navigate(to('/account'))} />
      <p className="mt-5">
        <Link
          to={to('/account/login')}
          className="inline-flex min-h-11 items-center font-medium underline decoration-brand-ink decoration-2 underline-offset-[0.35em]"
        >
          {t('auth.haveAccount')}
        </Link>
      </p>
    </AuthLayout>
  );
}
