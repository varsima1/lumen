import { useState } from 'react';
import { CarFrontIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Modal } from '@lumen/ui/components/Modal';
import { useSite } from '../../contexts/SiteContext.jsx';
import { RequestForm } from '../requests/RequestForm.jsx';
import { VehicleDialog } from '../vehicles/VehicleDialog.jsx';
import { CompatibilityDetails } from './CompatibilityStatus.jsx';
import { useCompatibility } from './useCompatibility.js';

/** Does it fit the visitor's vehicle? Shows the verdict with its evidence, or asks for the vehicle. */
export function VehicleCheck({ product, variant }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { vehicle, verdictFor } = useCompatibility([product._id]);
  const [choosing, setChoosing] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const compatibility = verdictFor(product._id);
  if (!product.category?.requiresCompatibility) return null;
  return (
    <div className="border-y border-border py-4">
      {compatibility ? (
        <CompatibilityDetails compatibility={compatibility} vehicle={vehicle} />
      ) : (
        <p className="flex items-start gap-3">
          <CarFrontIcon className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="font-medium">{vehicle?.label ?? t('product.checkFit')}</span>
        </p>
      )}
      <div className="mt-1 -mb-2 flex flex-wrap gap-x-6">
        <Button variant="link" onClick={() => setChoosing(true)}>
          {t(vehicle ? 'product.changeVehicle' : 'garage.choose')}
        </Button>
        {compatibility && compatibility.status !== 'verified' && (
          <Button variant="link" onClick={() => setConsulting(true)}>
            {t('request.consultation')}
          </Button>
        )}
      </div>
      <VehicleDialog open={choosing} onClose={() => setChoosing(false)} />
      <Modal open={consulting} onClose={() => setConsulting(false)} title={t('request.consultation')}>
        <RequestForm
          type="consultation"
          message={t('request.consultationMessage', {
            name: pick(product.name),
            sku: variant?.sku ?? product.sku,
          })}
          items={[{ product: product._id, variant: variant?._id ?? null, quantity: 1 }]}
        />
      </Modal>
    </div>
  );
}
