import { useTranslation } from 'react-i18next';
import { useToast } from '@lumen/ui/components/Toast';
import { removeVehicle, saveVehicle } from './garage.js';
import { labelParts } from './specs.js';

/** Saving and removing with a message; a removal can be undone from it. */
export function useGarageActions() {
  const { t } = useTranslation();
  const toast = useToast();
  return {
    save(vehicle) {
      saveVehicle(vehicle);
      toast.success(t('garage.savedMessage', { name: labelParts(vehicle).title }));
    },
    remove(vehicle) {
      const undo = removeVehicle(vehicle.clientId);
      toast.success(
        t('garage.removedMessage', { name: labelParts(vehicle).title }),
        <button
          type="button"
          onClick={() => {
            undo();
            toast.dismiss();
          }}
        >
          {t('garage.undo')}
        </button>,
      );
    },
  };
}
