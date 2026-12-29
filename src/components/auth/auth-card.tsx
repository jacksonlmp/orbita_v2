import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';
import { GlassCard } from '@/components/ui/glass-card';

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <GlassCard className="w-full max-w-md p-8">
        <Logo className="mb-6 h-14 w-auto" />
        <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-gray-400">{subtitle}</p>
        {children}
        {footer && <div className="mt-6 text-center text-sm text-gray-400">{footer}</div>}
      </GlassCard>
    </div>
  );
}
