'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { AccountMenu, roleLabel, type AccountUser } from './account-menu';
import { BackgroundImage } from './background-image';
import { BrandLogo } from './brand-logo';
import { useSidebar } from './sidebar-context';
import { UserAvatar } from './user-avatar';
import {
  IconArchive,
  IconBox,
  IconChart,
  IconChevronDown,
  IconChevronLeft,
  IconClock,
  IconFile,
  IconHandshake,
  IconHome,
  IconImage,
  IconInbox,
  IconInvoice,
  IconQuote,
  IconSettings,
  IconShield,
  IconTag,
  IconTruck,
  IconUsers,
  IconWallet,
  IconWarehouse,
  IconX,
} from './icons';

type NavIcon = (props: { size?: number; className?: string }) => React.ReactNode;

interface NavLink {
  label: string;
  href: string;
  /** Shown only to users holding this permission; omitted = everyone. */
  permission?: string;
  icon?: NavIcon;
}

interface NavEntry extends NavLink {
  /** Nested pages, shown indented under this entry and expandable. */
  children?: NavLink[];
  /** Starts the administration section (a divider and label are drawn above it). */
  adminSection?: boolean;
}

/** The single source of the main navigation: order, routes, icons and permissions. */
const NAV: NavEntry[] = [
  { label: 'Dashboard', href: '/dashboard', icon: IconHome },
  { label: 'Vendor Management', href: '/vendors', permission: 'vendor.read', icon: IconHandshake },
  {
    label: 'Product Management',
    href: '/products',
    permission: 'product.read',
    icon: IconBox,
    children: [
      { label: 'Brands', href: '/companies', permission: 'company.read', icon: IconTag },
      { label: 'Inventory', href: '/inventory', permission: 'stock.read', icon: IconWarehouse },
    ],
  },
  { label: 'Customer Management', href: '/customers', permission: 'customer.read', icon: IconUsers },
  { label: 'Enquiry Management', href: '/enquiries', permission: 'enquiry.read', icon: IconInbox },
  { label: 'Quotation Management', href: '/quotations', permission: 'quotation.read', icon: IconQuote },
  { label: 'Proforma Invoice', href: '/proforma-invoices', permission: 'proforma.read', icon: IconInvoice },
  { label: 'Final Invoice', href: '/final-invoices', permission: 'invoice.read', icon: IconFile },
  { label: 'Payment Management', href: '/payments', permission: 'payment.read', icon: IconWallet },
  { label: 'Delivery Management', href: '/deliveries', permission: 'delivery.read', icon: IconTruck },
  { label: 'Reports & Analytics', href: '/reports', permission: 'analytics.dashboard', icon: IconChart },
  { label: 'Sales History', href: '/sales-history', permission: 'analytics.products', icon: IconClock },
  {
    label: 'Admin Console',
    href: '/admin',
    permission: 'settings.manage',
    adminSection: true,
    icon: IconShield,
    children: [{ label: 'Appearance', href: '/appearance', permission: 'settings.manage', icon: IconImage }],
  },
  { label: 'Settings', href: '/settings', icon: IconSettings },
];

/**
 * Entries this user may see. A child the user may open stays reachable even
 * when its parent is hidden: it is promoted to a top-level entry.
 */
function visibleNav(permissions: string[]): NavEntry[] {
  const allowed = (item: NavLink) => !item.permission || permissions.includes(item.permission);
  const result: NavEntry[] = [];
  for (const entry of NAV) {
    const children = (entry.children ?? []).filter(allowed);
    if (allowed(entry)) result.push({ ...entry, children });
    else result.push(...children.map((child, i) => ({ ...child, adminSection: entry.adminSection && i === 0 })));
  }
  return result;
}

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export function Sidebar({
  permissions,
  user,
  logoutAction,
  backgroundUrl = null,
}: {
  permissions: string[];
  user: AccountUser;
  logoutAction: () => Promise<void>;
  /** Admin-chosen sidebar image (Admin -> Appearance), or null for the default colours. */
  backgroundUrl?: string | null;
}) {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  // Groups start expanded; the user can fold them. Keyed by label.
  const [folded, setFolded] = useState<Record<string, boolean>>({});

  const entries = visibleNav(permissions);
  const primaryRole = user.roles[0] ? roleLabel(user.roles[0]) : 'no role';

  // Desktop collapsed = an icon-only rail. Labels, groups and the profile text
  // are hidden with `lg:hidden`, so the mobile drawer is unaffected.
  const hideWhenRail = collapsed && 'lg:hidden';

  const rowBase =
    'relative flex h-10 items-center gap-3 rounded-xl px-3 text-[0.92rem] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70 lg:justify-start';
  // The selected page: a solid panel with a gold edge.
  const activeRow =
    'bg-sidebar-active text-white before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r before:bg-sidebar-indicator';

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-sidebar/60 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />
      )}

      <aside
        id="sidebar"
        aria-label="Sidebar"
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex w-[17rem] max-w-[85vw] shrink-0 flex-col overflow-hidden text-sidebar-ink',
          'bg-[linear-gradient(180deg,rgb(var(--sidebar))_0%,rgb(var(--sidebar))_55%,rgb(var(--sidebar-deep))_100%)]',
          // Desktop: a floating rounded panel inset from the window edge.
          'transition-[width,transform] duration-200 ease-out lg:sticky lg:top-2 lg:z-30 lg:m-2 lg:h-[calc(100vh-1rem)] lg:max-w-none lg:transform-none lg:rounded-2xl lg:shadow-popover',
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-[15.5rem]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Admin-chosen image under a solid tint. */}
        <BackgroundImage src={backgroundUrl} overlayClassName="bg-sidebar/85" className="absolute inset-0" />

        {/* Brand */}
        <div
          className={clsx(
            'relative flex shrink-0 items-center border-b border-sidebar-border/70 px-4 pb-4 pt-5',
            collapsed && 'lg:justify-center lg:px-0',
          )}
        >
          <Link
            href="/dashboard"
            aria-label="Kenzo Infosystems - go to dashboard"
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70 lg:flex-none"
          >
            <BrandLogo className="h-9 w-9 shrink-0" />
            <span className={clsx('min-w-0 whitespace-nowrap text-[0.9rem] font-semibold leading-none tracking-[0.01em]', hideWhenRail)}>
              <span className="text-sidebar-strong">Kenzo Infosystems</span>{' '}
              <span className="text-sidebar-indicator">Pvt Ltd</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-controls="sidebar"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Show navigation labels' : 'Collapse navigation'}
            title={collapsed ? 'Show labels' : 'Collapse'}
            className="absolute -right-3.5 top-1/2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-ink shadow-card transition-colors hover:bg-sidebar-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70 lg:inline-flex"
          >
            <IconChevronLeft size={16} className={clsx('transition-transform duration-200', collapsed && 'rotate-180')} />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="absolute -right-3.5 top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-ink shadow-card transition-colors hover:bg-sidebar-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70 lg:hidden"
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Signed-in user */}
        <div className="relative shrink-0 px-3 pt-3">
          <AccountMenu
            user={user}
            logoutAction={logoutAction}
            panelClassName="left-0 top-full mt-2 !origin-top-left"
            triggerClassName={(open) =>
              clsx(
                'flex w-full items-center gap-3 rounded-xl border border-sidebar-border/80 bg-sidebar-surface/70 p-2.5 text-left transition-colors',
                'hover:bg-sidebar-hover/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70',
                open && 'bg-sidebar-hover/70',
                collapsed && 'lg:justify-center lg:p-2',
              )
            }
            trigger={({ open, photoVersion }) => (
              <>
                <span className="relative shrink-0">
                  <UserAvatar owner="me" fullName={user.fullName} version={photoVersion} size="card" ring />
                  {/* This session is signed in. */}
                  <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-success ring-2 ring-sidebar" />
                </span>
                <span className={clsx('min-w-0 flex-1', hideWhenRail)}>
                  <span className="block truncate text-[0.9rem] font-semibold leading-tight text-sidebar-strong">{user.fullName}</span>
                  <span className="mt-1 block truncate text-xs capitalize leading-tight text-sidebar-muted">{primaryRole}</span>
                </span>
                <IconChevronDown
                  size={18}
                  className={clsx('shrink-0 text-sidebar-ink transition-transform duration-200', open && 'rotate-180', hideWhenRail)}
                />
              </>
            )}
          />
        </div>

        {/* Navigation */}
        <nav aria-label="Main" className="sidebar-scroll relative flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          <ul className="space-y-1">
            {entries.map((entry) => {
              const children = entry.children ?? [];
              const selfActive = matches(pathname, entry.href);
              const childActive = children.some((child) => matches(pathname, child.href));
              const open = children.length > 0 && !folded[entry.label];
              const Icon = entry.icon;

              return (
                <li key={entry.href}>
                  {entry.adminSection && (
                    <div className="mb-2 mt-4 border-t border-sidebar-border/70 pt-3">
                      <p className={clsx('px-3 text-[0.68rem] font-semibold uppercase tracking-wider text-sidebar-muted', hideWhenRail)}>
                        Administration
                      </p>
                    </div>
                  )}

                  <div className="relative">
                    <Link
                      href={entry.href}
                      title={entry.label}
                      aria-current={selfActive ? 'page' : undefined}
                      className={clsx(
                        rowBase,
                        children.length > 0 && !collapsed && 'pr-11',
                        collapsed && 'lg:justify-center lg:px-0',
                        selfActive
                          ? activeRow
                          : childActive
                            ? 'bg-sidebar-hover text-sidebar-strong'
                            : 'text-sidebar-ink/85 hover:bg-sidebar-hover hover:text-sidebar-strong',
                      )}
                    >
                      {Icon && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                          <Icon size={18} />
                        </span>
                      )}
                      <span className={clsx('min-w-0 flex-1 truncate', hideWhenRail)}>{entry.label}</span>
                    </Link>

                    {children.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFolded((f) => ({ ...f, [entry.label]: open }))}
                        aria-expanded={open}
                        aria-controls={`nav-group-${entry.href.slice(1)}`}
                        aria-label={`${open ? 'Collapse' : 'Expand'} ${entry.label}`}
                        className={clsx(
                          'absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-sidebar-ink/85 transition-colors hover:bg-sidebar-hover hover:text-sidebar-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-indicator/70',
                          hideWhenRail,
                        )}
                      >
                        <IconChevronDown size={16} className={clsx('transition-transform duration-200', !open && '-rotate-90')} />
                      </button>
                    )}
                  </div>

                  {children.length > 0 && (
                    <ul
                      id={`nav-group-${entry.href.slice(1)}`}
                      className={clsx(
                        'ml-5 mt-1 space-y-1 border-l border-sidebar-border pl-2',
                        !open && 'hidden',
                        hideWhenRail,
                      )}
                    >
                      {children.map((child) => {
                        const active = matches(pathname, child.href);
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              aria-current={active ? 'page' : undefined}
                              className={clsx(
                                rowBase,
                                'h-9 text-[0.88rem]',
                                active ? activeRow : 'text-sidebar-ink/80 hover:bg-sidebar-hover hover:text-sidebar-strong',
                              )}
                            >
                              <span className="min-w-0 flex-1 truncate">{child.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className={clsx('relative shrink-0 border-t border-sidebar-border/70 px-5 py-4', hideWhenRail)}>
          <p className="text-sm font-semibold text-sidebar-strong">Kenzo Infosystems</p>
          <p className="mt-0.5 text-xs text-sidebar-muted">Business Management</p>
        </div>
      </aside>
    </>
  );
}
