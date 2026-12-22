import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ExternalLinkIcon, PlusIcon, SunMoonIcon, UserRoundIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { CommandMenu } from '@lumen/ui/components/CommandMenu';
import { useTheme } from '@lumen/ui/contexts/ThemeContext';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { useSite } from '@/contexts/SiteContext.jsx';
import { searchQuery } from '@/features/adminQueries.js';
import { RESOURCES } from '@/features/resources/index.js';
import { useCan } from '@/features/session/useSession.js';
import { openTab } from '@/lib/openTab.js';
import { publicUrl } from '@/lib/publicSite.js';
import { allowedNavigation } from './navigation.js';

const matches = (text) => {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return ({ label, hint = '' }) =>
    words.every((word) => `${label} ${hint}`.toLowerCase().includes(word));
};

function useRecords(query) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const text = useDebounced(query.trim());
  const { data = [], isFetching } = useQuery({ ...searchQuery(text), placeholderData: keepPreviousData });
  const items =
    query.trim().length < 2
      ? []
      : data.map(({ resource, id, title, subtitle, image }) => ({
          id: `${resource}/${id}`,
          label: title,
          hint: [t(`admin.resource.${resource}`), subtitle].filter(Boolean).join(' · '),
          image,
          icon: image ? undefined : RESOURCES[resource]?.icon,
          onSelect: () => navigate(`/${resource}/${id}`),
        }));
  return { items, loading: isFetching || text !== query.trim() };
}

function useCommands() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const navigate = useNavigate();
  const can = useCan();
  const { setTheme } = useTheme();
  const pages = allowedNavigation(can).flatMap((group) =>
    group.items.map(({ to, label, icon }) => ({
      id: to,
      label: t(label),
      hint: t(`admin.nav.${group.key}`),
      icon,
      onSelect: () => navigate(to),
    })),
  );
  const create = Object.entries(RESOURCES)
    .filter(([, config]) => !config.noCreate && can(`${config.permission}:write`))
    .map(([name]) => ({
      id: `new-${name}`,
      label: t(`admin.new.${name}`),
      icon: PlusIcon,
      onSelect: () => navigate(`/${name}/new`),
    }));
  const other = [
    {
      id: 'profile',
      label: t('admin.screen.profile'),
      icon: UserRoundIcon,
      onSelect: () => navigate('/profile'),
    },
    {
      id: 'site',
      label: t('admin.nav.viewSite'),
      icon: ExternalLinkIcon,
      onSelect: () => openTab(publicUrl('/', lang)),
    },
    ...['light', 'dark', 'system'].map((theme) => ({
      id: `theme-${theme}`,
      label: t(`theme.${theme}`),
      icon: SunMoonIcon,
      onSelect: () => setTheme(theme),
    })),
  ];
  return { pages, create, other };
}

const SHOWN_AT_FIRST = 8;

/** Search over records plus every page and action the role may use. */
function Palette({ open, onClose }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const records = useRecords(query);
  const { pages, create, other } = useCommands();
  const filter = matches(query);
  const typed = query.trim() !== '';
  const list = (items) => (typed ? items.filter(filter) : items.slice(0, SHOWN_AT_FIRST));
  return (
    <CommandMenu
      open={open}
      onClose={onClose}
      query={query}
      onQuery={setQuery}
      loading={typed && records.loading}
      title={t('admin.command.title')}
      placeholder={t('admin.command.placeholder')}
      groups={[
        { id: 'records', heading: t('admin.command.records'), items: records.items },
        { id: 'pages', heading: t('admin.command.pages'), items: list(pages) },
        { id: 'create', heading: t('admin.command.create'), items: list(create) },
        { id: 'other', heading: t('admin.command.other'), items: list(other) },
      ]}
    />
  );
}

/** Mounted anew each time it opens, so the last search does not linger. */
export function CommandPalette({ open, onClose }) {
  const [session, setSession] = useState({ open, id: 0 });
  if (open !== session.open) setSession({ open, id: session.id + (open ? 1 : 0) });
  return <Palette key={session.id} {...{ open, onClose }} />;
}
