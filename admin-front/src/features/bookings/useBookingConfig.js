import { useQuery } from '@tanstack/react-query';
import { useSite } from '@/contexts/SiteContext.jsx';
import { adminSettingsQuery } from '@/features/adminQueries.js';
import { useCan } from '@/features/useAdmin.js';

/** Opening hours are public; capacity and closed dates only reach roles that may read the settings. */
export function useBookingConfig() {
  const { settings } = useSite();
  const { data } = useQuery({
    ...adminSettingsQuery(),
    enabled: useCan()('settings:read'),
    staleTime: 60_000,
  });
  return data?.settings.booking ?? settings.booking;
}
