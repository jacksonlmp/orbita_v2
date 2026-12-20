'use client';

import clsx from 'clsx';
import { LayoutDashboard, LayoutGrid, Orbit } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useModules } from '@/hooks/finance';
import { ModuleIcon } from '@/components/ui/module-icon';
import { initials, profile } from '@/lib/profile';

function NavItem({
  href,
  label,
  icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={clsx(
        'flex h-12 items-center gap-3 rounded-xl border px-3 text-base font-medium transition',
        active
          ? 'border-accent/40 bg-accent/15 text-white shadow-glow'
          : 'border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-100',
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className="hidden truncate lg:inline">{label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { data: modules } = useModules();
  const enabled = modules?.filter((module) => module.enabled) ?? [];

  return (
    <aside className="glass sticky top-4 flex h-[calc(100vh-2rem)] w-[76px] shrink-0 flex-col p-3 lg:w-64">
      <div className="mb-6 flex items-center gap-3 px-1 pt-1">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-violet shadow-glow">
          <Orbit size={20} className="text-white" />
        </div>
        <span className="hidden text-xl font-semibold tracking-tight text-white lg:inline">Orbita</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
        <NavItem href="/" label="Dashboard" icon={<LayoutDashboard size={18} />} active={pathname === '/'} />
        {enabled.map((module) =>
          module.children.length > 0 ? (
            <div key={module.key} className="mt-3 flex flex-col gap-1.5">
              <p className="mb-0.5 hidden items-center gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500 lg:flex">
                {module.name}
              </p>
              <div className="mx-2 mb-1 border-t border-white/10 lg:hidden" />
              {module.children
                .filter((child) => child.enabled)
                .map((child) => (
                  <NavItem
                    key={child.key}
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

      <div
        title={profile.name}
        className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2.5"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-violet text-sm font-semibold text-white">
          {initials(profile.name)}
        </div>
        <div className="hidden min-w-0 leading-tight lg:block">
          <p className="truncate text-base font-medium text-gray-100">{profile.name}</p>
          <p className="text-xs text-gray-500">Minha conta</p>
        </div>
      </div>
    </aside>
  );
}
