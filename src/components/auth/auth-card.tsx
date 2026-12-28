import { Orbit } from 'lucide-react';
import type { ReactNode } from 'react';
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
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-violet shadow-glow">
            <Orbit size={22} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Orbita</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-gray-400">{subtitle}</p>
        {children}
        {footer && <div className="mt-6 text-center text-sm text-gray-400">{footer}</div>}
      </GlassCard>
    </div>
  );
}
