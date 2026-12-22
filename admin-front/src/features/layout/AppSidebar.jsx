import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Logo, LogoMark } from '@lumen/ui/components/Logo';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@lumen/ui/components/sidebar';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '@/contexts/SiteContext.jsx';
import { resourceListQuery } from '@/features/adminQueries.js';
import { useCan } from '@/features/session/useSession.js';
import { allowedNavigation, isCurrent } from './navigation.js';
import { UserMenu } from './UserMenu.jsx';

const OPEN_AT_FIRST = new Set(['overview', 'requests', 'catalog']);
const REFRESH_MS = 60_000;

function LiveCount({ item, className }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    ...resourceListQuery(item.to.slice(1), { ...item.count, limit: 1 }),
    refetchInterval: REFRESH_MS,
  });
  const total = data?.meta.total;
  if (!total) return null;
  return (
    <span
      className={cn(
        'type-figure grid h-5.5 min-w-5.5 shrink-0 place-items-center rounded-full bg-white/12 px-1.5 text-sm leading-none text-white',
        className,
      )}
    >
      <span className="sr-only">{t('admin.nav.waiting')}: </span>
      {total > 99 ? '99+' : total}
    </span>
  );
}

function Entry({ item, collapsed }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const { icon: IconComponent, to } = item;
  const label = t(item.label);
  const active = isCurrent(to, pathname);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={label}
        className="h-auto min-h-10 gap-3 px-3 py-2 text-base leading-snug group-data-[collapsible=icon]:h-11! group-data-[collapsible=icon]:w-12! group-data-[collapsible=icon]:px-3.5! pointer-coarse:min-h-11 [&>span:last-child]:whitespace-normal [&_svg]:size-5"
      >
        <Link to={to} aria-current={active ? 'page' : undefined} onClick={() => setOpenMobile(false)}>
          <IconComponent strokeWidth={1.75} aria-hidden />
          <span className={cn('min-w-0 grow', collapsed && 'sr-only')}>{label}</span>
          {item.count && (
            <LiveCount
              item={item}
              className={collapsed && 'absolute top-0.5 right-0 h-4.5 min-w-4.5 bg-brand px-1 text-xs'}
            />
          )}
        </Link>
      </SidebarMenuButton>
      {active && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-1.5 left-0 w-1.5 bg-[#f9333b] [clip-path:polygon(60%_0,100%_0,40%_100%,0_100%)]"
        />
      )}
    </SidebarMenuItem>
  );
}

function Group({ group, collapsed }) {
  const { t } = useTranslation();
  const id = useId();
  const { pathname } = useLocation();
  const hasCurrent = group.items.some(({ to }) => isCurrent(to, pathname));
  const [open, setOpen] = useState(OPEN_AT_FIRST.has(group.key) || hasCurrent);
  useEffect(() => {
    if (hasCurrent) setOpen(true);
  }, [hasCurrent]);
  const name = t(`admin.nav.${group.key}`);
  const entries = (
    <SidebarMenu aria-label={name} className="gap-0.5">
      {group.items.map((item) => (
        <Entry key={item.to} {...{ item, collapsed }} />
      ))}
    </SidebarMenu>
  );
  if (collapsed) return <div className="border-t border-sidebar-border py-2 first:border-0">{entries}</div>;
  return (
    <div className="py-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-10 w-full items-center justify-between rounded-md px-3 text-left text-sm font-medium text-night-muted hover:text-white pointer-coarse:min-h-11"
      >
        {name}
        <ChevronDownIcon className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <div id={id} hidden={!open}>
        {entries}
      </div>
    </div>
  );
}

export function AppSidebar() {
  const { t } = useTranslation();
  const { settings } = useSite();
  const { state, isMobile } = useSidebar();
  const collapsed = state === 'collapsed' && !isMobile;
  const groups = allowedNavigation(useCan());
  return (
    <Sidebar collapsible="icon" className="border-sidebar-border [&_:focus-visible]:outline-white">
      <SidebarHeader className="h-16 justify-center px-4 group-data-[collapsible=icon]:px-2">
        <Link
          to="/"
          aria-label={`Lumen Automotive: ${t('admin.screen.dashboard')}`}
          className="flex h-12 items-center text-white"
        >
          {collapsed ? <LogoMark className="mx-auto h-8" /> : <Logo settings={settings} onDark />}
        </Link>
      </SidebarHeader>
      <SidebarContent className="gap-0 px-2 pb-4 group-data-[collapsible=icon]:overflow-y-auto">
        <nav aria-label={t('admin.nav.label')}>
          {groups.map((group) => (
            <Group key={group.key} {...{ group, collapsed }} />
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <UserMenu collapsed={collapsed} />
      </SidebarFooter>
    </Sidebar>
  );
}
