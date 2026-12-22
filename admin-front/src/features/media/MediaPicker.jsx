import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Modal } from '@lumen/ui/components/Modal';
import { MediaGrid } from './MediaGrid.jsx';

export function MediaPicker({ open, onClose, onPick, kind, multiple = false }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState([]);
  const close = () => {
    setSelected([]);
    onClose();
  };
  const toggle = (media) => {
    const exists = selected.some(({ _id }) => _id === media._id);
    if (exists) setSelected(selected.filter(({ _id }) => _id !== media._id));
    else setSelected(multiple ? [...selected, media] : [media]);
  };
  const confirm = () => {
    onPick(selected);
    close();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      size="xl"
      title={t('admin.media.choose')}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="dark" disabled={!selected.length} onClick={confirm}>
            {t('admin.media.use')}
          </Button>
        </>
      }
    >
      <MediaGrid
        kind={kind}
        selected={selected}
        onSelect={toggle}
        onUploaded={(files) => setSelected(multiple ? [...selected, ...files] : files.slice(0, 1))}
      />
    </Modal>
  );
}
