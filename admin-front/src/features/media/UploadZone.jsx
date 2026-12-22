import { useState } from 'react';
import { UploadIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TextField } from '@lumen/ui/components/Field';
import { cn } from '@lumen/ui/lib/utils';
import { FileButton } from '@/components/FileButton.jsx';
import { useUpload } from './useUpload.js';

const ACCEPT = { image: 'image/jpeg,image/png,image/webp,image/avif,image/gif', document: 'application/pdf' };

export function UploadZone({ kind, onUploaded }) {
  const { t } = useTranslation();
  const [over, setOver] = useState(false);
  const [folder, setFolder] = useState('');
  const upload = useUpload(folder);
  const send = (files) => files.length && upload.mutate(files, { onSuccess: onUploaded });
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        send([...event.dataTransfer.files]);
      }}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border border-dashed p-4',
        over ? 'border-brand-ink bg-muted' : 'border-input',
      )}
    >
      <p className="text-muted-foreground">{t('admin.media.dropHint')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <TextField
          label={t('admin.field.folder')}
          labelHidden
          placeholder={t('admin.field.folder')}
          maxLength={60}
          value={folder}
          onChange={(event) => setFolder(event.target.value)}
          className="w-44"
        />
        <FileButton
          variant="dark"
          multiple
          busy={upload.isPending}
          accept={kind ? ACCEPT[kind] : Object.values(ACCEPT).join(',')}
          onFiles={send}
        >
          <UploadIcon aria-hidden />
          {t(upload.isPending ? 'common.loading' : 'admin.media.upload')}
        </FileButton>
      </div>
    </div>
  );
}
