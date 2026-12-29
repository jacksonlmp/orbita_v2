'use client';

import clsx from 'clsx';
import { LayoutDashboard, LayoutGrid, Loader2, Menu } from 'lucide-react';
import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconButton } from '@/components/ui/button';
import { useModules } from '@/hooks/finance';
import { ModuleIcon } from '@/components/ui/module-icon';
import { useUser } from '@/hooks/account';
import { initials } from '@/lib/profile';
import { Logo } from '@/components/brand/logo';

function NavIcon({ icon }: { icon: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className="shrink-0">{pending ? <Loader2 size={20} className="animate-spin" /> : icon}</span>;
}

function NavItem({
  href,
  label,
  icon,
  active,
  nested,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  nested?: boolean;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={clsx(
        'flex h-11 shrink-0 items-center gap-3 rounded-lg border px-3 text-sm font-medium transition',
        nested && 'ml-4 md:ml-0 lg:ml-3',
        active
          ? 'border-accent/40 bg-accent/15 text-white'
          : 'border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-100',
      )}
    >
      <NavIcon icon={icon} />
      <span className="truncate md:hidden lg:inline">{label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { data: modules } = useModules();
  const { data: user } = useUser();
  const name = user?.name ?? '';
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const enabled = modules?.filter((module) => module.enabled) ?? [];

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-canvas px-4 py-2 md:hidden">
        <Logo className="h-8 w-auto" />
        <IconButton aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={24} />
        </IconButton>
      </header>
      {open && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={clsx(
          'glass fixed inset-y-2 left-2 z-50 w-72 flex-col bg-[#10131c] p-3',
          'md:sticky md:inset-auto md:top-4 md:z-auto md:flex md:h-[calc(100vh-2rem)] md:w-[76px] md:shrink-0 md:bg-white/[0.04]',
          'lg:w-fit lg:min-w-52',
          open ? 'flex' : 'hidden',
        )}
      >
        <div className="mb-6 flex shrink-0 justify-center pt-1">
          <Logo variant="symbol" className="h-11 w-11 lg:hidden" />
          <Logo className="hidden h-12 w-auto lg:block" />
        </div>

        <nav className="flex flex-1 flex-col gap-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <NavItem
            href="/"
            label="Dashboard"
            icon={<LayoutDashboard size={20} />}
            active={pathname === '/'}
          />
          {enabled.map((module) =>
            module.children.length > 0 ? (
              <div key={module.key} className="mt-3 flex flex-col gap-2">
                <p className="mb-1 flex items-center gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400 md:hidden lg:flex">
                  {module.name}
                </p>
                <div className="mx-2 mb-1 hidden border-t border-white/10 md:block lg:hidden" />
                {module.children
                  .filter((child) => child.enabled)
                  .map((child) => (
                    <NavItem
                      key={child.key}
                      nested
                      href={child.href}
                      label={child.name}
                      icon={<ModuleIcon name={child.icon} size={20} />}
                      active={pathname === child.href}
                    />
                  ))}
              </div>
            ) : (
              <NavItem
                key={module.key}
                href={module.href}
                label={module.name}
                icon={<ModuleIcon name={module.icon} size={20} />}
                active={pathname.startsWith(module.href)}
              />
            ),
          )}
        </nav>

        <div className="mt-3">
          <NavItem
            href="/modulos"
            label="Gerenciar módulos"
            icon={<LayoutGrid size={20} />}
            active={pathname === '/modulos'}
          />
        </div>

        <Link
          href="/conta"
          title="Minha conta"
          className={clsx(
            'mt-3 flex items-center gap-3 rounded-lg border p-3 transition',
            pathname === '/conta'
              ? 'border-accent/40 bg-accent/15'
              : 'border-white/10 bg-white/5 hover:bg-white/10',
          )}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white">
            {initials(name)}
          </div>
          <div className="min-w-0 max-w-36 leading-tight md:hidden lg:block">
            <p className="truncate text-sm font-medium text-gray-100">{name}</p>
            <p className="text-xs text-gray-400">Minha conta</p>
          </div>
        </Link>
      </aside>
    </>
  );
}
