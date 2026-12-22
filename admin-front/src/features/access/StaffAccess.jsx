import { CopyIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Input } from '@lumen/ui/components/input';
import { useConfirm } from '@lumen/ui/contexts/Confirm';
import { api } from '@lumen/shared-utils/api';
import { Panel } from '@/components/Panel.jsx';
import { useCopy } from '@/components/useCopy.js';
import { SessionList } from '@/features/account/SessionList.jsx';
import { staffSessionsQuery } from '@/features/adminQueries.js';
import { useSession } from '@/features/session/useSession.js';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';

/** Issues a single-use password link that the administrator passes on personally. */
function ResetLink({ record }) {
  const { t } = useTranslation();
  const copy = useCopy();
  const create = useAdminMutation(() => api.post(`/admin/staff/${record._id}/reset-link`));
  return (
    <Panel title={t('admin.staff.resetTitle')} text={t('admin.staff.resetText')}>
      {create.data ? (
        <div className="flex flex-wrap gap-2">
          <Input
            readOnly
            value={create.data.link}
            aria-label={t('admin.staff.resetTitle')}
            onFocus={(event) => event.target.select()}
            className="min-w-0 grow basis-60"
          />
          <Button variant="outline" onClick={() => copy(create.data.link)}>
            <CopyIcon aria-hidden />
            {t('admin.action.copy')}
          </Button>
        </div>
      ) : (
        <Button variant="outline" busy={create.isPending} onClick={() => create.mutate()}>
          {t('admin.staff.createLink')}
        </Button>
      )}
    </Panel>
  );
}

function TwoFactor({ record, canWrite }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const reset = useAdminMutation(() => api.post(`/admin/users/${record._id}/reset-mfa`), {
    success: t('admin.staff.mfaReset'),
  });
  async function ask() {
    const accepted = await confirm({
      title: t('admin.staff.resetMfa'),
      text: t('admin.staff.resetMfaText', { name: record.name }),
      action: t('admin.staff.resetMfa'),
      danger: true,
    });
    if (accepted) reset.mutate();
  }
  return (
    <Panel title={t('admin.mfa.title')} text={t(record.mfaEnabled ? 'admin.mfa.on' : 'admin.staff.mfaOff')}>
      {record.mfaEnabled && canWrite && (
        <Button variant="outline" busy={reset.isPending} onClick={ask}>
          {t('admin.staff.resetMfa')}
        </Button>
      )}
    </Panel>
  );
}

function Sessions({ record, canWrite }) {
  const { t } = useTranslation();
  const path = `/admin/users/${record._id}/sessions`;
  const closeAll = useAdminMutation(() => api.remove(path), { success: t('admin.session.allClosed') });
  return (
    <Panel
      title={t('admin.session.title')}
      actions={
        canWrite && (
          <Button variant="link" busy={closeAll.isPending} onClick={() => closeAll.mutate()}>
            {t('admin.session.closeAll')}
          </Button>
        )
      }
    >
      <SessionList query={staffSessionsQuery(record._id)} path={path} canRevoke={canWrite} />
    </Panel>
  );
}

/** Sign-in of a colleague: password link, second factor and open sessions. */
export function StaffAccess({ record }) {
  const { t } = useTranslation();
  const { user } = useSession();
  const canWrite = useCan()('users:write');
  if (user._id === record._id)
    return (
      <p className="border-l-2 border-border py-1 pl-4">
        {t('admin.staff.ownAccount')}{' '}
        <Button variant="link" to="/profile" className="px-0">
          {t('admin.screen.profile')}
        </Button>
      </p>
    );
  return (
    <div className="space-y-10">
      {canWrite && <ResetLink record={record} />}
      <TwoFactor {...{ record, canWrite }} />
      <Sessions {...{ record, canWrite }} />
    </div>
  );
}
