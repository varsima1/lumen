import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImagePlusIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { recordQuery } from '@/features/adminQueries.js';
import { MediaPicker } from '@/features/media/MediaPicker.jsx';
import { MediaThumb } from '@/features/media/MediaThumb.jsx';
import { FieldGroup } from './FieldGroup.jsx';
import { MoveButtons } from './ListInput.jsx';

/** One file from the media library. Page blocks store only its id, so details are fetched when needed. */
export function MediaInput({ control, field, ...shell }) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const { value, onChange } = control;
  const isId = typeof value === 'string' && value !== '';
  const { data } = useQuery({ ...recordQuery('media', isId ? value : null), gcTime: 60_000 });
  const media = isId ? data : value;
  return (
    <FieldGroup {...shell}>
      <div className="flex flex-wrap items-center gap-4">
        {media && <MediaThumb media={media} />}
        <div className="min-w-0 grow basis-40 space-y-2">
          {media && <p className="text-sm break-all">{media.filename}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" ref={control.ref} onClick={() => setPicking(true)}>
              <ImagePlusIcon aria-hidden />
              {t(media ? 'admin.media.change' : 'admin.media.choose')}
            </Button>
            {media && !field.required && (
              <Button variant="ghost" onClick={() => onChange(null)}>
                {t('admin.action.remove')}
              </Button>
            )}
          </div>
        </div>
      </div>
      <MediaPicker
        open={picking}
        kind={field.type === 'document' ? 'document' : 'image'}
        onClose={() => setPicking(false)}
        onPick={(files) => onChange(files[0])}
      />
    </FieldGroup>
  );
}

/** Ordered pictures. The first one represents the record in lists. */
export function MediaListInput({ control, field: _field, ...shell }) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const { value = [], onChange } = control;
  function move(from, to) {
    const next = [...value];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }
  return (
    <FieldGroup {...shell}>
      {value.length > 0 && (
        <ol className="mb-3 flex flex-wrap gap-4">
          {value.map((media, index) => (
            <li key={media._id} className="w-33">
              <MediaThumb media={media} className="h-28 w-33" />
              <div className="flex">
                <MoveButtons index={index} count={value.length} move={move} name={media.filename} />
                <IconButton
                  label={`${t('admin.action.remove')}: ${media.filename}`}
                  className="text-danger"
                  onClick={() => onChange(value.filter((item) => item !== media))}
                >
                  <XIcon strokeWidth={1.75} aria-hidden />
                </IconButton>
              </div>
            </li>
          ))}
        </ol>
      )}
      <Button variant="outline" onClick={() => setPicking(true)}>
        <ImagePlusIcon aria-hidden />
        {t('admin.media.add')}
      </Button>
      <MediaPicker
        open={picking}
        multiple
        kind="image"
        onClose={() => setPicking(false)}
        onPick={(files) =>
          onChange([...value, ...files.filter((file) => !value.some((item) => item._id === file._id))])
        }
      />
    </FieldGroup>
  );
}
