import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Modal } from '@lumen/ui/components/Modal';
import { StatusBadge } from '@lumen/ui/components/Badge';
import { useToast } from '@lumen/ui/components/Toast';
import { api } from '@lumen/shared-utils/api';
import { rules } from '@lumen/shared-utils/forms';
import { FormError } from '@/components/FormError.jsx';
import { PasswordField } from '@/components/PasswordField.jsx';
import { useSubmit } from '@/components/useSubmit.js';
import { CodeField } from '@/features/auth/CodeField.jsx';
import { Enrolment } from '@/features/auth/Enrolment.jsx';
import { RecoveryCodes } from '@/features/auth/RecoveryCodes.jsx';
import { useSession, useSessionActions } from '@/features/session/useSession.js';

/** Password and a fresh code, asked before anything that weakens or replaces the second factor. */
function ProofDialog({ title, text, action, danger, mutation, onSuccess, onClose }) {
  const { t } = useTranslation();
  const id = useId();
  const form = useForm({ defaultValues: { password: '', code: '' } });
  const submit = useSubmit(form, mutation, onSuccess);
  return (
    <Modal
      open
      size="sm"
      title={title}
      description={text}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form={id}
            variant={danger ? 'destructive' : 'dark'}
            busy={mutation.isPending}
          >
            {action}
          </Button>
        </>
      }
    >
      <form id={id} noValidate onSubmit={submit} className="space-y-5">
        <FormError form={form} />
        <PasswordField
          label={t('auth.password')}
          autoComplete="current-password"
          error={form.formState.errors.password?.message}
          {...form.register('password', rules.required)}
        />
        <CodeField form={form} label={t('admin.mfa.code')} />
      </form>
    </Modal>
  );
}

/** Second factor of the signed-in person: switch on, new recovery codes, switch off. */
export function MfaPanel() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useSession();
  const { refresh } = useSessionActions();
  const [dialog, setDialog] = useState(null);
  const [codes, setCodes] = useState(null);
  const renew = useMutation({ mutationFn: (values) => api.post('/auth/mfa/recovery-codes', values) });
  const disable = useMutation({ mutationFn: (values) => api.post('/auth/mfa/disable', values) });
  const close = () => setDialog(null);
  function finish() {
    setCodes(null);
    close();
    refresh();
  }
  return (
    <>
      <StatusBadge tone={user.mfaEnabled ? 'ok' : 'warn'} className="mb-4 font-medium">
        {t(user.mfaEnabled ? 'admin.mfa.on' : 'admin.mfa.off')}
      </StatusBadge>
      <div className="flex flex-wrap gap-2">
        {user.mfaEnabled ? (
          <>
            <Button variant="outline" onClick={() => setDialog('renew')}>
              {t('admin.mfa.newCodes')}
            </Button>
            <Button variant="ghost" className="text-danger" onClick={() => setDialog('disable')}>
              {t('admin.mfa.disable')}
            </Button>
          </>
        ) : (
          <Button variant="dark" onClick={() => setDialog('enable')}>
            {t('admin.mfa.enable')}
          </Button>
        )}
      </div>
      <Modal
        open={dialog === 'enable' && !codes}
        title={t('admin.mfa.setupTitle')}
        description={t('admin.mfa.setupText')}
        onClose={close}
      >
        <Enrolment onEnabled={setCodes} />
      </Modal>
      {/* Closing without the confirmation would lose the codes, so only the button closes this one. */}
      <Modal
        open={Boolean(codes)}
        title={t('admin.mfa.codesTitle')}
        description={t('admin.mfa.codesText')}
        onClose={() => toast.error(t('admin.mfa.keepFirst'))}
      >
        {codes && <RecoveryCodes codes={codes} onDone={finish} />}
      </Modal>
      {dialog === 'renew' && !codes && (
        <ProofDialog
          title={t('admin.mfa.newCodes')}
          text={t('admin.mfa.newCodesText')}
          action={t('admin.action.create')}
          mutation={renew}
          onClose={close}
          onSuccess={({ recoveryCodes }) => setCodes(recoveryCodes)}
        />
      )}
      {dialog === 'disable' && (
        <ProofDialog
          danger
          title={t('admin.mfa.disable')}
          text={t('admin.mfa.disableText')}
          action={t('admin.mfa.disable')}
          mutation={disable}
          onClose={close}
          onSuccess={() => {
            toast.success(t('admin.mfa.disabled'));
            finish();
          }}
        />
      )}
    </>
  );
}
