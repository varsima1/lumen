import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { TextArea } from '@lumen/ui/components/Field';
import { formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { useRecordActions } from '@/features/useAdmin.js';
import { Panel } from '@/components/Panel.jsx';

/** Remarks for colleagues. They are only ever added, so the course of a request stays readable. */
export function Notes({ resource, record, canWrite }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { change } = useRecordActions(resource);
  const [text, setText] = useState('');
  const notes = [...(record.notes ?? [])].reverse();
  function add(event) {
    event.preventDefault();
    change.mutate({ id: record._id, data: { note: text } }, { onSuccess: () => setText('') });
  }
  return (
    <Panel title={t('admin.summary.notes')} as="h3">
      {canWrite && (
        <form onSubmit={add} className="mb-4 space-y-3">
          <TextArea
            label={t('admin.field.newNote')}
            labelHidden
            placeholder={t('admin.hint.note')}
            rows={2}
            maxLength={2000}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {text.trim() && (
            <Button type="submit" variant="dark" busy={change.isPending}>
              {t('admin.requests.addNote')}
            </Button>
          )}
        </form>
      )}
      {!notes.length && !canWrite && (
        <p className="text-muted-foreground">{t('admin.requests.noNotes')}</p>
      )}
      <ol className="space-y-4">
        {notes.map((note, index) => (
          <li key={note._id ?? index} className="border-l-2 border-border pl-4">
            <p className="break-words whitespace-pre-line">{note.text}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[note.author, note.createdAt && formatDateTime(note.createdAt, lang)]
                .filter(Boolean)
                .join(', ')}
            </p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
