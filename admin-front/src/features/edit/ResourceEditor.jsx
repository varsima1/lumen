import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { EyeIcon } from 'lucide-react';
import { Button } from '@lumen/ui/components/button';
import { useConfirm } from '@lumen/ui/contexts/Confirm';
import { api } from '@lumen/shared-utils/api';
import { useSite } from '@/contexts/SiteContext.jsx';
import { AdminForm } from '@/features/form/AdminForm.jsx';
import { recordLabel } from '@/features/references.js';
import { SUMMARIES } from '@/features/summaries/index.js';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';
import { EditHeading } from './EditHeading.jsx';
import { History } from './History.jsx';

function EditActions({ config, isNew, save, isDirty, pending }) {
  const { t } = useTranslation();
  if (!config.drafts)
    return (
      <Button type="submit" busy={pending} disabled={!isNew && !isDirty}>
        {t('common.save')}
      </Button>
    );
  return (
    <>
      {!isNew && (
        <Button variant="outline" disabled={pending} onClick={() => save('preview')}>
          <EyeIcon aria-hidden />
          {t('admin.action.preview')}
        </Button>
      )}
      <Button type="submit" variant="dark" busy={pending} disabled={!isNew && !isDirty}>
        {t('admin.action.saveDraft')}
      </Button>
      <Button disabled={pending} onClick={() => save('publish')}>
        {t('admin.action.publish')}
      </Button>
    </>
  );
}

/** Saves the record and, for pages, publishes it or opens the preview the server prepares. */
function useSave({ resource, record }) {
  const { t } = useTranslation();
  const path = `/admin/${resource}`;
  const isNew = !record?._id;
  return useAdminMutation(
    async ({ data, action }) => {
      const body = action === 'publish' ? { ...data, publish: true } : data;
      const unchanged = !isNew && !Object.keys(body).length;
      const saved = isNew
        ? await api.post(path, body)
        : unchanged
          ? record
          : await api.patch(`${path}/${record._id}`, body);
      const preview = action === 'preview' ? await api.post(`${path}/${saved._id}/preview`) : null;
      return { saved, previewUrl: preview?.url };
    },
    { success: (_result, { action }) => t(action === 'publish' ? 'admin.toast.published' : 'common.saved') },
  );
}

export function ResourceEditor({ resource, config, record }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const can = useCan();
  const mutation = useSave({ resource, record });
  const isNew = !record?._id;
  const title = isNew ? t(`admin.new.${resource}`) : recordLabel(resource, record, pick);
  const Summary = !isNew && SUMMARIES[config.summary];

  async function onSave(data, { action, showErrors, release }) {
    if (
      action === 'publish' &&
      !(await confirm({
        title: t('admin.confirm.publishTitle'),
        text: t('admin.confirm.publishText'),
        action: t('admin.action.publish'),
      }))
    )
      return;
    // Opened before the request, because browsers block windows opened later.
    const preview = action === 'preview' ? window.open('', '_blank') : null;
    if (preview) preview.opener = null;
    mutation.mutate(
      { data, action },
      {
        onSuccess({ saved, previewUrl }) {
          if (preview) preview.location = previewUrl;
          if (!isNew) return;
          release();
          navigate(`/${resource}/${saved._id}`, { replace: true });
        },
        onError(error) {
          preview?.close();
          showErrors(error.fields);
        },
      },
    );
  }
  return (
    <>
      <EditHeading {...{ resource, config, record, title }} />
      <AdminForm
        sections={config.sections}
        record={record}
        readOnly={!can(`${config.permission}:write`)}
        onSave={onSave}
        actions={(form) => <EditActions {...{ config, isNew, ...form }} pending={mutation.isPending} />}
        before={Summary && <Summary record={record} />}
        after={!isNew && <History {...{ resource, record }} label={recordLabel(resource, record, historyText)} />}
      />
    </>
  );
}

/** The log keeps the Georgian name of a record. */
const historyText = (text) => (typeof text === 'object' ? text?.ka : text);
