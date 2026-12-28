'use client';

import { Analytics } from '@vercel/analytics/next';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { isPublicPath } from '@/lib/public-paths';
import { Sidebar } from './sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isPublicPath(pathname)) return <main>{children}</main>;
  return (
    <>
      <div className="flex min-h-screen gap-4 p-4">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Analytics />
    </>
  );
}
