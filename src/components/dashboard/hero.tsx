'use client';

import { currentHour } from '@/lib/dates';
import { Logo } from '@/components/brand/logo';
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
    <section className="glass relative overflow-hidden px-8 py-8">
      {banner.image && (
        <>
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${banner.image}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
        </>
      )}
      <div className={`pointer-events-none absolute inset-0 ${BANNER_THEMES[banner.theme].tint}`} />
      {banner.showArt && (
        <Logo
          variant="symbol"
          className="pointer-events-none absolute right-8 top-1/2 hidden h-32 w-32 -translate-y-1/2 opacity-40 md:block"
        />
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
