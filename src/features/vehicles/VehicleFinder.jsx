import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { api } from '@lumen/shared-utils/api';
import { useSite } from '../../contexts/SiteContext.jsx';
import { CompactFinder, PageFinder } from './FinderLayouts.jsx';
import { useVehicleSearch } from './FinderSearch.jsx';
import { selectVehicle, toVehicle } from './garage.js';
import { HeroFinder } from './HeroFinder.jsx';
import { useFinder } from './useFinder.js';

/** Makes the vehicle active and reports it, then calls `onSelect` or opens the compatibility results. */
function useVehicleSubmit(onSelect) {
  const { to } = useSite();
  const navigate = useNavigate();
  return (vehicle) => {
    selectVehicle(vehicle);
    api.post('/events', { metric: 'vehicle_selected', subject: vehicle.generation }).catch(() => {});
    if (onSelect) onSelect(vehicle);
    else navigate(to('/finder'));
  };
}

/** Search line above, configurator or search results below, all sharing one state. */
function useFinderParts({ variant, initial, step, onSelect, submitLabel }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  // The docked line asks for data only when the visitor turns to it.
  const [enabled, setEnabled] = useState(variant !== 'hero');
  const finder = useFinder({ initial, step, enabled });
  const submit = useVehicleSubmit(onSelect);
  // A result with its engine is an exact variant; anything less continues with the open questions.
  const search = useVehicleSearch((hit) => (hit.engine ? submit(toVehicle(hit)) : finder.start(hit)));
  return {
    finder,
    search,
    listId: useId(),
    prepare: () => setEnabled(true),
    hasVin: Boolean(settings.vin?.enabled),
    submit,
    submitLabel: submitLabel ?? t('finder.submit'),
  };
}

const VARIANTS = { page: PageFinder, dialog: CompactFinder, hero: HeroFinder };

/**
 * Vehicle configurator: free text, step by step, or VIN.
 * `variant`: `hero` is one docked line that opens into a panel, `page` the full layout for a dark band,
 * `dialog` one column on the current surface. Without `onSelect(vehicle)` it opens the results page.
 * `initial` (records) and `step` reopen an existing vehicle at one question.
 */
export function VehicleFinder({ variant = 'page', ...props }) {
  const Layout = VARIANTS[variant];
  return <Layout parts={useFinderParts({ variant, ...props })} />;
}
