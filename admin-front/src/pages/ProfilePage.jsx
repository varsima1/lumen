import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { ChangePasswordForm } from '@/features/account/ChangePasswordForm.jsx';
import { MfaPanel } from '@/features/account/MfaPanel.jsx';
import { ProfileForm } from '@/features/account/ProfileForm.jsx';
import { SessionList } from '@/features/account/SessionList.jsx';
import { ownSessionsQuery } from '@/features/adminQueries.js';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useSession, useSessionActions } from '@/features/session/useSession.js';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { user } = useSession();
  const { signOut } = useSessionActions();
  return (
    <>
      <ScreenHeading
        title={t('admin.screen.profile')}
        text={[user.email, pick(user.role?.name)].filter(Boolean).join(', ')}
      />
      <div className="grid max-w-6xl items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]">
        <div className="min-w-0 space-y-12">
          <Panel title={t('account.profile')}>
            <ProfileForm />
          </Panel>
          <Panel title={t('theme.label')}>
            <ThemeSwitcher />
          </Panel>
        </div>
        <div className="min-w-0 space-y-12">
          <Panel title={t('admin.mfa.title')} text={t('admin.mfa.text')}>
            <MfaPanel />
          </Panel>
          <Panel title={t('auth.changePassword')}>
            <ChangePasswordForm />
          </Panel>
          <Panel
            title={t('admin.session.title')}
            text={t('admin.session.text')}
            actions={
              <Button
                variant="link"
                busy={signOut.isPending}
                onClick={() => signOut.mutate({ everywhere: true })}
              >
                {t('auth.signOutAll')}
              </Button>
            }
          >
            <SessionList query={ownSessionsQuery()} path="/auth/sessions" />
          </Panel>
        </div>
      </div>
    </>
  );
}
