'use client';

import clsx from 'clsx';
import { Hourglass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { describeDeadline } from '@/domain/deadline';
import { formatDateBR } from '@/lib/dates';

const TONES = { ok: 'text-gray-400', warn: 'text-amber-400', danger: 'text-red-400' };

export function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const { label, tone } = describeDeadline(date, now);
  return (
    <span
      className={clsx('inline-flex items-center gap-1 text-xs', TONES[tone])}
      title={`Prazo ${formatDateBR(date)}`}
    >
      <Hourglass size={12} /> {label}
    </span>
  );
}
