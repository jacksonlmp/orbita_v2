'use client';

import { currentHour } from '@/lib/dates';
import { useUser } from '@/hooks/account';
import { BANNER_THEMES, type Banner } from '@/domain/dashboard/layout';

function greeting(hour: number) {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function Hero({
  pendingCount,
  monthLabel,
  banner,
}: {
  pendingCount: number | null;
  monthLabel: string;
  banner: Banner;
}) {
  const { data: user } = useUser();
  const message =
    pendingCount === null
      ? 'Carregando o resumo das suas finanças...'
      : pendingCount === 0
        ? `Nenhuma conta pendente em ${monthLabel}. Tudo em dia.`
        : `Você tem ${pendingCount} ${pendingCount === 1 ? 'conta pendente' : 'contas pendentes'} em ${monthLabel}.`;

  return (
    <section className="glass relative overflow-hidden px-8 py-7">
      {banner.image && (
        <>
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${banner.image}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
        </>
      )}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${BANNER_THEMES[banner.theme].gradient}`}
      />
      {banner.showArt && (
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -right-4 top-1/2 hidden h-64 w-64 -translate-y-1/2 opacity-90 md:block"
        >
          <defs>
            <linearGradient id="hero-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id="hero-b" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <polygon points="100,20 170,60 170,140 100,180 30,140 30,60" fill="url(#hero-a)" opacity="0.35" />
          <polygon points="100,20 170,60 100,100 30,60" fill="url(#hero-b)" />
          <polygon points="30,60 100,100 100,180 30,140" fill="url(#hero-a)" opacity="0.6" />
          <polygon points="170,60 100,100 100,180 170,140" fill="url(#hero-b)" opacity="0.5" />
          <polyline points="30,60 100,100 170,60" fill="none" stroke="white" strokeOpacity="0.35" />
          <line x1="100" y1="100" x2="100" y2="180" stroke="white" strokeOpacity="0.35" />
        </svg>
      )}
      <div className="relative max-w-xl">
        {banner.showGreeting && (
          <p className="text-sm text-gray-300">
            {greeting(currentHour())}
            {user && `, ${user.name.split(' ')[0]}`}
          </p>
        )}
        {banner.title && (
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-white">{banner.title}</h1>
        )}
        {banner.showSummary && <p className="mt-2 text-sm text-gray-300">{message}</p>}
      </div>
    </section>
  );
}
