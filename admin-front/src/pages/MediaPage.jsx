import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { MediaDetails } from '@/features/media/MediaDetails.jsx';
import { MediaGrid } from '@/features/media/MediaGrid.jsx';

export default function MediaPage() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(null);
  return (
    <>
      <ScreenHeading title={t('admin.screen.media')} text={t('admin.media.text')} />
      <MediaGrid onSelect={setOpen} />
      <MediaDetails media={open} onClose={() => setOpen(null)} />
    </>
  );
}
